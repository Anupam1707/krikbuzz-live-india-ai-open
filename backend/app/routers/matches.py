import uuid
from typing import Literal
from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.auth import require_admin
from app.cricket_engine import compute_scoreboard
from app.db import get_db
from app.models import Ball, InningsSummary, Match, Prediction, User
from app.schemas import BallOut, LeaderboardEntry, SimulateRequest
from app.simulator import emit_ball
from app.ws_hub import ws_hub

router = APIRouter(prefix="/api/matches", tags=["matches"])


@router.get("")
async def list_matches(db: AsyncSession = Depends(get_db)) -> dict:
    res = await db.execute(select(Match).order_by(Match.created_at.asc()))
    matches = res.scalars().all()
    out = []
    for m in matches:
        b_res = await db.execute(select(Ball).where(Ball.match_id == m.id).order_by(Ball.seq.asc()))
        balls = list(b_res.scalars().all())
        sb = compute_scoreboard(balls, team_a=m.team_a, team_b=m.team_b, overs_per_innings=m.overs_per_innings)
        out.append(
            {
                "id": m.id,
                "title": m.title,
                "team_a": m.team_a,
                "team_b": m.team_b,
                "overs_per_innings": m.overs_per_innings,
                "status": m.status,
                "current_innings": m.current_innings,
                "scoreboard": sb,
            }
        )
    return {"matches": out}


@router.get("/{match_id}")
async def get_match(match_id: str, db: AsyncSession = Depends(get_db)) -> dict:
    match = await db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")

    b_res = await db.execute(select(Ball).where(Ball.match_id == match_id).order_by(Ball.seq.asc()))
    balls = list(b_res.scalars().all())
    sb = compute_scoreboard(balls, team_a=match.team_a, team_b=match.team_b, overs_per_innings=match.overs_per_innings)

    sum_res = await db.execute(
        select(InningsSummary)
        .where(InningsSummary.match_id == match_id)
        .order_by(InningsSummary.created_at.desc())
        .limit(3)
    )
    summaries = [
        {"innings": s.innings, "summary_text": s.summary_text, "highlights": s.highlights}
        for s in sum_res.scalars().all()
    ]

    return {
        "id": match.id,
        "title": match.title,
        "team_a": match.team_a,
        "team_b": match.team_b,
        "overs_per_innings": match.overs_per_innings,
        "status": match.status,
        "current_innings": match.current_innings,
        "scoreboard": sb,
        "innings_summaries": summaries,
    }


@router.get("/{match_id}/balls")
async def get_balls(
    match_id: str,
    since: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
) -> dict:
    match = await db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")

    res = await db.execute(
        select(Ball)
        .where(Ball.match_id == match_id, Ball.seq > since)
        .order_by(Ball.seq.asc())
    )
    balls = [BallOut.model_validate(b).model_dump(mode="json") for b in res.scalars().all()]
    return {"balls": balls}


@router.get("/{match_id}/leaderboard")
async def get_leaderboard(match_id: str, db: AsyncSession = Depends(get_db)) -> dict:
    stmt = (
        select(
            User.id,
            User.name,
            func.coalesce(func.sum(Prediction.points_awarded), 0).label("points"),
            func.count(Prediction.id).label("predictions_count"),
        )
        .join(Prediction, Prediction.user_id == User.id)
        .where(Prediction.match_id == match_id)
        .group_by(User.id, User.name)
        .order_by(desc("points"), desc("predictions_count"))
        .limit(50)
    )
    res = await db.execute(stmt)
    entries = [
        LeaderboardEntry(
            user_id=row.id,
            name=row.name,
            points=int(row.points),
            predictions_count=int(row.predictions_count),
        ).model_dump(mode="json")
        for row in res.all()
    ]
    return {"leaderboard": entries}


@router.post("/{match_id}/simulate", status_code=status.HTTP_201_CREATED)
async def simulate_ball(
    match_id: str,
    payload: SimulateRequest | None = Body(default=None),
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    ball = await emit_ball(db, match_id, custom=payload)
    return {"ball": BallOut.model_validate(ball).model_dump(mode="json")}


class ReactionRequest(BaseModel):
    emoji: Literal["🔥", "🏏", "💀", "👏", "😱"]


@router.post("/{match_id}/react", status_code=status.HTTP_202_ACCEPTED)
async def send_reaction(match_id: str, payload: ReactionRequest) -> dict:
    await ws_hub.broadcast(
        match_id,
        {"type": "reaction", "id": str(uuid.uuid4()), "emoji": payload.emoji},
    )
    return {"ok": True}
