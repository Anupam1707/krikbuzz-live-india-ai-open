from types import SimpleNamespace
import pytest
from app.cricket_engine import compute_run_rate, compute_scoreboard, format_overs
from app.predictions import is_over_locked, runs_to_bucket, score_prediction


def _ball(**kwargs):
    defaults = dict(
        seq=1,
        innings=1,
        over_num=1,
        ball_in_over=1,
        is_legal=True,
        extra_type=None,
        runs_off_bat=0,
        extras=0,
        total_runs=0,
        is_wicket=False,
        wicket_kind=None,
        batter="V. Kohli",
        non_striker="R. Sharma",
        bowler="M. Starc",
    )
    defaults.update(kwargs)
    return SimpleNamespace(**defaults)


def test_format_overs_and_run_rate():
    assert format_overs(0) == "0.0"
    assert format_overs(5) == "0.5"
    assert format_overs(6) == "1.0"
    assert format_overs(14) == "2.2"
    assert compute_run_rate(0, 0) == 0.0
    assert compute_run_rate(18, 12) == 9.0


def test_scoreboard_ignores_wides_noballs_in_overs():
    balls = [
        _ball(seq=1, runs_off_bat=4, total_runs=4, is_legal=True),
        _ball(seq=2, extra_type="wide", extras=1, total_runs=1, is_legal=False),
        _ball(seq=3, extra_type="noball", runs_off_bat=2, extras=1, total_runs=3, is_legal=False),
        _ball(seq=4, is_wicket=True, wicket_kind="bowled", is_legal=True),
    ]
    sb = compute_scoreboard(balls)
    assert sb["runs"] == 8
    assert sb["wickets"] == 1
    assert sb["legal_balls"] == 2
    assert sb["overs"] == "0.2"
    assert sb["run_rate"] == 24.0
    assert sb["batters"][0]["runs"] == 6
    assert sb["batters"][0]["balls"] == 3  # wide excluded from batter balls
    assert sb["partnership"] == {"runs": 0, "balls": 0}  # last ball was a wicket
    assert 0 <= sb["pressure_index"] <= 100
    assert sb["win_probability"]["IND"] + sb["win_probability"]["AUS"] == pytest.approx(100.0)
    assert sb["over_breakdown"] == [{"over": 1, "runs": 8, "wickets": 1}]


def test_prediction_buckets_and_scoring():
    assert runs_to_bucket(0) == "0-5"
    assert runs_to_bucket(5) == "0-5"
    assert runs_to_bucket(6) == "6-10"
    assert runs_to_bucket(10) == "6-10"
    assert runs_to_bucket(11) == "11+"

    assert score_prediction("0-5", "0-5") == 10
    assert score_prediction("0-5", "6-10") == 3
    assert score_prediction("6-10", "11+") == 3
    assert score_prediction("0-5", "11+") == 0


def test_over_locking():
    balls = [_ball(seq=1, over_num=1), _ball(seq=2, over_num=2)]
    assert is_over_locked(balls, 1) is True
    assert is_over_locked(balls, 2) is True
    assert is_over_locked(balls, 3) is False


def test_innings_two_target_and_required_run_rate():
    balls = [
        _ball(seq=1, innings=1, over_num=1, runs_off_bat=6, total_runs=6),
        _ball(seq=2, innings=1, over_num=1, runs_off_bat=4, total_runs=4),
        _ball(seq=3, innings=2, over_num=1, runs_off_bat=2, total_runs=2, batter="T. Head", bowler="J. Bumrah"),
    ]
    sb = compute_scoreboard(balls, team_a="IND", team_b="AUS", overs_per_innings=2)
    assert sb["current_innings"] == 2
    assert sb["target"] == 11
    assert sb["runs"] == 2
    # 9 runs needed off 11 remaining balls -> (9 * 6) / 11 = 4.91
    assert sb["required_run_rate"] == pytest.approx(4.91, abs=0.01)
