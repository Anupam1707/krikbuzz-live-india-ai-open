import json
import logging
import re
from typing import Any
import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.config import get_settings
from app.cricket_engine import compute_scoreboard
from app.models import Ball, InningsSummary, Match

logger = logging.getLogger(__name__)
settings = get_settings()

ABUSIVE_PATTERNS = [
    r"\b(fuck|shit|bitch|asshole|bastard|dick|cunt|slut|whore|idiot|moron|stupid|loser|kill yourself|kys)\b",
    r"\b(mc|bc|bhenchod|madarchod|chutiya|harami|kamina)\b",
]
_ABUSE_RE = re.compile("|".join(ABUSIVE_PATTERNS), re.IGNORECASE)


async def _call_llm(system_prompt: str, user_prompt: str, timeout: float = 8.0) -> str | None:
    """Unified async LLM caller for Gemini / Groq / OpenRouter. Returns None if unconfigured or on error."""
    provider = settings.LLM_PROVIDER.lower()
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            if provider == "gemini" and settings.GEMINI_API_KEY:
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{settings.LLM_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
                )
                payload = {
                    "systemInstruction": {"parts": [{"text": system_prompt}]},
                    "contents": [{"parts": [{"text": user_prompt}]}],
                    "generationConfig": {"temperature": 0.2, "maxOutputTokens": 250},
                }
                resp = await client.post(url, json=payload)
                resp.raise_for_status()
                data = resp.json()
                return data["candidates"][0]["content"]["parts"][0]["text"].strip()

            if provider in ("groq", "openrouter"):
                api_key = settings.GROQ_API_KEY if provider == "groq" else settings.OPENROUTER_API_KEY
                if not api_key:
                    return None
                base_url = (
                    "https://api.groq.com/openai/v1/chat/completions"
                    if provider == "groq"
                    else "https://openrouter.ai/api/v1/chat/completions"
                )
                resp = await client.post(
                    base_url,
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": settings.LLM_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.2,
                        "max_tokens": 250,
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                return data["choices"][0]["message"]["content"].strip()
    except Exception as exc:
        logger.warning("LLM call failed (%s); using deterministic fallback", exc)
    return None


def fallback_ball_commentary(ball: dict[str, Any]) -> str:
    batter = ball["batter"]
    bowler = ball["bowler"]
    runs = ball["runs_off_bat"]
    extra = ball.get("extra_type")
    if ball["is_wicket"]:
        kind = ball.get("wicket_kind") or "out"
        return f"WICKET! {bowler} strikes — {batter} is {kind}!"
    if extra == "wide":
        return f"Wide down the leg side from {bowler}, {ball['total_runs']} extra."
    if extra == "noball":
        return f"No ball from {bowler}! {batter} picks up {ball['total_runs']} total runs."
    if runs == 6:
        return f"SIX! {batter} launches {bowler} high over the ropes!"
    if runs == 4:
        return f"FOUR! Crisp boundary by {batter} off {bowler}."
    if runs == 0:
        return f"Dot ball. {bowler} keeps it tight to {batter}."
    return f"{batter} works {bowler} for {runs} run{'s' if runs > 1 else ''}."


async def generate_ball_commentary(ball_data: dict[str, Any]) -> str:
    system = (
        "You are a concise cricket commentator. Write exactly ONE short, vivid sentence "
        "describing ONLY the delivery in the provided JSON. Do not invent any facts or stats."
    )
    llm_out = await _call_llm(system, json.dumps(ball_data), timeout=4.0)
    if llm_out:
        return llm_out.splitlines()[0][:240]
    return fallback_ball_commentary(ball_data)


async def moderate_chat_message(text: str) -> tuple[bool, str | None]:
    """Return (allowed, reason). Blocks abuse/harassment/profanity with HTTP 422."""
    if _ABUSE_RE.search(text):
        return False, "Message blocked by moderation: abusive or offensive language."

    if settings.GEMINI_API_KEY or settings.GROQ_API_KEY or settings.OPENROUTER_API_KEY:
        system = (
            "You are a strict chat moderator for a sports fan chat. "
            "Reply with ONLY 'ALLOW' or 'BLOCK' (if the message contains abuse, slurs, harassment, threats, or hate speech)."
        )
        verdict = await _call_llm(system, text, timeout=3.0)
        if verdict and verdict.upper().startswith("BLOCK"):
            return False, "Message blocked by AI moderation."

    return True, None


def _grounded_fallback_answer(question: str, scoreboard: dict[str, Any], balls: list[Ball]) -> str:
    q = question.lower()
    if not balls:
        return "No deliveries have been bowled yet in this match, so I cannot answer that from match data."

    if "top scorer" in q or "highest" in q and ("run" in q or "scorer" in q or "batter" in q or "batsman" in q):
        if scoreboard["batters"]:
            top = scoreboard["batters"][0]
            return f"The top scorer is {top['name']} with {top['runs']} runs off {top['balls']} balls ({top['fours']} fours, {top['sixes']} sixes)."
        return "No batting data is available yet."

    if "wicket" in q and ("most" in q or "top" in q or "leading" in q or "bowler" in q):
        if scoreboard["bowlers"]:
            top = scoreboard["bowlers"][0]
            return f"The leading wicket-taker is {top['name']} with {top['wickets']} wicket(s) in {top['overs']} overs ({top['runs']} runs conceded)."
        return "No bowling data is available yet."

    if "score" in q or "run rate" in q or "overs" in q:
        return (
            f"{scoreboard['batting_team']} are {scoreboard['runs']}/{scoreboard['wickets']} "
            f"in {scoreboard['overs']} overs (run rate: {scoreboard['run_rate']})."
        )

    if "last ball" in q or "latest" in q:
        last = balls[-1]
        return f"Last ball ({last.over_num}.{last.ball_in_over}): {last.bowler} to {last.batter}, {last.total_runs} run(s). {last.commentary or ''}".strip()

    return (
        "I can only answer questions backed by the stored match data (runs, wickets, overs, run rate, batters, and bowlers). "
        "The stored data does not contain enough information to answer that question."
    )


async def ask_match(db: AsyncSession, match_id: str, question: str) -> str:
    match = await db.get(Match, match_id)
    if not match:
        return "Match not found in stored data."

    res = await db.execute(select(Ball).where(Ball.match_id == match_id).order_by(Ball.seq.asc()))
    balls = list(res.scalars().all())
    scoreboard = compute_scoreboard(balls, team_a=match.team_a, team_b=match.team_b)

    context = {
        "match_id": match.id,
        "title": match.title,
        "status": match.status,
        "score": f"{scoreboard['runs']}/{scoreboard['wickets']}",
        "overs": scoreboard["overs"],
        "run_rate": scoreboard["run_rate"],
        "batting_team": scoreboard["batting_team"],
        "bowling_team": scoreboard["bowling_team"],
        "batters": scoreboard["batters"],
        "bowlers": scoreboard["bowlers"],
        "total_deliveries_recorded": len(balls),
    }

    system = (
        "You are Krikbuzz Live AI Analyst. Answer the user's question using ONLY the JSON match data provided. "
        "NEVER invent, guess, or extrapolate any number, player, or event not present in the JSON. "
        "If the JSON cannot answer the question (e.g., toss, weather, pitch report, future outcome), "
        "explicitly refuse and state that the stored match data does not contain that information."
    )
    user_prompt = f"Match Data:\n{json.dumps(context)}\n\nQuestion: {question}"
    llm_answer = await _call_llm(system, user_prompt, timeout=6.0)
    if llm_answer:
        return llm_answer
    return _grounded_fallback_answer(question, scoreboard, balls)


async def generate_innings_summary(
    db: AsyncSession, match: Match, innings: int, innings_balls: list[Ball]
) -> InningsSummary:
    sb = compute_scoreboard(innings_balls, team_a=match.team_a, team_b=match.team_b)
    top_bat = sb["batters"][0] if sb["batters"] else None
    top_bowl = sb["bowlers"][0] if sb["bowlers"] else None

    highlights = [
        f"Final Innings {innings} Total: {sb['batting_team']} {sb['runs']}/{sb['wickets']} in {sb['overs']} overs (RR {sb['run_rate']}).",
        f"Top Batter: {top_bat['name']} — {top_bat['runs']} ({top_bat['balls']} balls)." if top_bat else "No batting highlights.",
        f"Top Bowler: {top_bowl['name']} — {top_bowl['wickets']}/{top_bowl['runs']} ({top_bowl['overs']} ov)." if top_bowl else "No bowling highlights.",
    ]
    summary_text = f"Innings {innings} concluded at {sb['runs']}/{sb['wickets']}."

    summary = InningsSummary(
        match_id=match.id,
        innings=innings,
        loop_count=match.loop_count,
        summary_text=summary_text,
        highlights=highlights,
    )
    db.add(summary)
    await db.commit()
    await db.refresh(summary)
    return summary
