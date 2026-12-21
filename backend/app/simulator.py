import asyncio
import logging
import random
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.ai_service import (
    fallback_ball_commentary,
    generate_ball_commentary,
    generate_innings_summary,
)
from app.config import get_settings
from app.db import AsyncSessionLocal
from app.models import Ball, Match
from app.predictions import score_completed_over
from app.schemas import BallOut, SimulateRequest
from app.ws_hub import ws_hub

logger = logging.getLogger(__name__)
settings = get_settings()

TEAM_A_BATTERS = ["R. Sharma", "Y. Jaiswal", "V. Kohli", "S. Yadav", "H. Pandya", "R. Jadeja", "R. Pant"]
TEAM_B_BATTERS = ["T. Head", "M. Marsh", "S. Smith", "G. Maxwell", "M. Stoinis", "T. David", "P. Cummins"]
TEAM_A_BOWLERS = ["J. Bumrah", "A. Singh", "M. Siraj", "K. Yadav", "A. Patel"]
TEAM_B_BOWLERS = ["M. Starc", "P. Cummins", "J. Hazlewood", "A. Zampa", "G. Maxwell"]

OUTCOME_WEIGHTS = [
    (0, None, False, 30),
    (1, None, False, 32),
    (2, None, False, 10),
    (4, None, False, 12),
    (6, None, False, 6),
    (0, "wide", False, 4),
    (1, "noball", False, 2),
    (0, None, True, 4),
]


def _pick_random_outcome() -> tuple[int, str | None, bool]:
    choices = [(r, e, w) for r, e, w, _ in OUTCOME_WEIGHTS]
    weights = [wt for _, _, _, wt in OUTCOME_WEIGHTS]
    return random.choices(choices, weights=weights, k=1)[0]


async def _enrich_commentary_background(ball_id: int, match_id: str, ball_payload: dict) -> None:
    """Non-blocking background AI commentary enrichment (M6a)."""
    try:
        commentary = await generate_ball_commentary(ball_payload)
        async with AsyncSessionLocal() as session:
            ball = await session.get(Ball, ball_id)
            if ball:
                ball.commentary = commentary
                await session.commit()
        await ws_hub.broadcast(
            match_id,
            {"type": "commentary", "ball_id": ball_id, "seq": ball_payload["seq"], "commentary": commentary},
        )
    except Exception as exc:
        logger.warning("Background commentary failed for ball %s: %s", ball_id, exc)


async def emit_ball(
    db: AsyncSession, match_id: str, custom: SimulateRequest | None = None
) -> Ball:
    """Persist one delivery, score completed overs, broadcast immediately via WS, and enrich commentary async."""
    match = await db.get(Match, match_id)
    if not match:
        match = Match(
            id=match_id,
            title=f"Match {match_id}",
            team_a="IND",
            team_b="AUS",
            overs_per_innings=5,
            status="live",
            current_innings=1,
        )
        db.add(match)
        await db.flush()

    max_seq_res = await db.execute(select(func.coalesce(func.max(Ball.seq), 0)).where(Ball.match_id == match_id))
    next_seq = max(int(max_seq_res.scalar_one()), match.last_seq) + 1
    match.last_seq = next_seq

    inn_balls_res = await db.execute(
        select(Ball)
        .where(Ball.match_id == match_id, Ball.innings == match.current_innings)
        .order_by(Ball.seq.asc())
    )
    inn_balls = list(inn_balls_res.scalars().all())
    legal_count = sum(1 for b in inn_balls if b.is_legal)
    wickets_count = sum(1 for b in inn_balls if b.is_wicket)

    # Check if innings ended -> transition innings or loop demo match
    max_legal = match.overs_per_innings * 6
    if legal_count >= max_legal or wickets_count >= 10:
        if inn_balls:
            summary = await generate_innings_summary(db, match, match.current_innings, inn_balls)
            await ws_hub.broadcast(
                match_id,
                {
                    "type": "innings_summary",
                    "innings": match.current_innings,
                    "summary": summary.summary_text,
                    "highlights": summary.highlights,
                },
            )
        if match.current_innings == 1:
            match.current_innings = 2
            inn_balls = []
            legal_count = 0
            wickets_count = 0
        else:
            # Loop demo match forever while keeping seq strictly increasing
            await db.execute(delete(Ball).where(Ball.match_id == match_id))
            match.current_innings = 1
            match.loop_count += 1
            inn_balls = []
            legal_count = 0
            wickets_count = 0
            await db.flush()

    over_num = (legal_count // 6) + 1
    ball_in_over = (legal_count % 6) + 1

    batters_pool = TEAM_A_BATTERS if match.current_innings == 1 else TEAM_B_BATTERS
    bowlers_pool = TEAM_B_BOWLERS if match.current_innings == 1 else TEAM_A_BOWLERS

    striker = batters_pool[min(wickets_count, len(batters_pool) - 1)]
    non_striker = batters_pool[min(wickets_count + 1, len(batters_pool) - 1)]
    bowler = bowlers_pool[(over_num - 1) % len(bowlers_pool)]

    if custom is not None:
        runs_off_bat = custom.runs_off_bat
        extra_type = custom.extra_type
        extras = custom.extras if extra_type else 0
        if extra_type in ("wide", "noball") and extras == 0:
            extras = 1
        is_wicket = custom.is_wicket
        wicket_kind = custom.wicket_kind or ("bowled" if is_wicket else None)
        striker = custom.batter or striker
        non_striker = custom.non_striker or non_striker
        bowler = custom.bowler or bowler
    else:
        runs_off_bat, extra_type, is_wicket = _pick_random_outcome()
        extras = 1 if extra_type in ("wide", "noball") else 0
        wicket_kind = random.choice(["bowled", "caught", "lbw"]) if is_wicket else None

    is_legal = extra_type not in ("wide", "noball")
    total_runs = runs_off_bat + extras

    ball_dict = {
        "match_id": match_id,
        "seq": next_seq,
        "innings": match.current_innings,
        "over_num": over_num,
        "ball_in_over": ball_in_over,
        "is_legal": is_legal,
        "extra_type": extra_type,
        "runs_off_bat": runs_off_bat,
        "extras": extras,
        "total_runs": total_runs,
        "is_wicket": is_wicket,
        "wicket_kind": wicket_kind,
        "batter": striker,
        "non_striker": non_striker,
        "bowler": bowler,
    }
    ball_dict["commentary"] = fallback_ball_commentary(ball_dict)

    ball = Ball(**ball_dict)
    db.add(ball)
    await db.flush()

    # Score over if 6th legal ball of this over just completed
    if is_legal and (legal_count + 1) % 6 == 0:
        await score_completed_over(db, match_id, match.current_innings, over_num)

    await db.commit()
    await db.refresh(ball)

    payload = BallOut.model_validate(ball).model_dump(mode="json")
    await ws_hub.broadcast(match_id, payload)

    # Non-blocking LLM commentary enrichment
    asyncio.create_task(_enrich_commentary_background(ball.id, match_id, payload))
    return ball


async def run_demo_simulator() -> None:
    """Background loop driving always-live `demo` match every <= 3 seconds."""
    logger.info("Starting always-live demo simulator (interval=%.2fs)", settings.SIMULATOR_INTERVAL_SECONDS)
    while True:
        try:
            async with AsyncSessionLocal() as session:
                await emit_ball(session, "demo")
        except asyncio.CancelledError:
            logger.info("Demo simulator stopped")
            raise
        except Exception as exc:
            logger.exception("Simulator iteration failed: %s", exc)
        await asyncio.sleep(settings.SIMULATOR_INTERVAL_SECONDS)
