from types import SimpleNamespace
import pytest
from app.ai_service import (
    _grounded_fallback_answer,
    fallback_ball_commentary,
    moderate_chat_message,
)
from app.cricket_engine import compute_scoreboard


@pytest.mark.asyncio
async def test_moderation_blocks_abuse_and_allows_banter():
    allowed, _ = await moderate_chat_message("What a six by Kohli!")
    assert allowed is True

    blocked, reason = await moderate_chat_message("You are a total idiot and loser")
    assert blocked is False
    assert reason is not None


def test_grounded_qa_answers_from_data_and_refuses_unknown():
    balls = [
        SimpleNamespace(
            seq=1,
            innings=1,
            over_num=1,
            ball_in_over=1,
            is_legal=True,
            extra_type=None,
            runs_off_bat=6,
            extras=0,
            total_runs=6,
            is_wicket=False,
            wicket_kind=None,
            batter="V. Kohli",
            non_striker="R. Sharma",
            bowler="M. Starc",
            commentary="SIX!",
        )
    ]
    sb = compute_scoreboard(balls)
    ans_top = _grounded_fallback_answer("Who is the top scorer?", sb, balls)
    assert "V. Kohli" in ans_top
    assert "6" in ans_top

    ans_unknown = _grounded_fallback_answer("What is the weather in Melbourne?", sb, balls)
    assert "does not contain" in ans_unknown.lower() or "cannot" in ans_unknown.lower()


def test_fallback_commentary_uses_only_ball_data():
    line = fallback_ball_commentary(
        {
            "batter": "R. Sharma",
            "bowler": "P. Cummins",
            "runs_off_bat": 4,
            "extra_type": None,
            "total_runs": 4,
            "is_wicket": False,
        }
    )
    assert "R. Sharma" in line
    assert "P. Cummins" in line
    assert "FOUR" in line
