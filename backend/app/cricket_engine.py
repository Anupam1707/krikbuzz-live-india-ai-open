from collections import defaultdict
from typing import Any


def format_overs(legal_balls: int) -> str:
    return f"{legal_balls // 6}.{legal_balls % 6}"


def compute_run_rate(total_runs: int, legal_balls: int) -> float:
    if legal_balls <= 0:
        return 0.0
    return round((total_runs * 6.0) / legal_balls, 2)


def compute_scoreboard(balls: list[Any], team_a: str = "IND", team_b: str = "AUS") -> dict[str, Any]:
    """
    Compute full cricket scoreboard strictly from persisted ball records.
    Handles multiple innings and returns current innings + full breakdown.
    """
    innings_stats: dict[int, dict[str, Any]] = {}
    batter_stats: dict[str, dict[str, Any]] = defaultdict(lambda: {"runs": 0, "balls": 0, "fours": 0, "sixes": 0, "out": False})
    bowler_stats: dict[str, dict[str, Any]] = defaultdict(lambda: {"legal_balls": 0, "runs": 0, "wickets": 0})

    for b in balls:
        inn = b.innings
        if inn not in innings_stats:
            innings_stats[inn] = {
                "innings": inn,
                "batting_team": team_a if inn == 1 else team_b,
                "bowling_team": team_b if inn == 1 else team_a,
                "runs": 0,
                "wickets": 0,
                "legal_balls": 0,
                "extras": 0,
            }
        st = innings_stats[inn]
        st["runs"] += b.total_runs
        st["extras"] += b.extras
        if b.is_legal:
            st["legal_balls"] += 1
        if b.is_wicket:
            st["wickets"] += 1

        # Batter stats (wides do not count as balls faced by batter)
        bat = batter_stats[b.batter]
        bat["runs"] += b.runs_off_bat
        if b.extra_type != "wide":
            bat["balls"] += 1
        if b.runs_off_bat == 4:
            bat["fours"] += 1
        elif b.runs_off_bat == 6:
            bat["sixes"] += 1
        if b.is_wicket:
            bat["out"] = True

        # Bowler stats (byes/legbyes don't count against bowler runs)
        bowl = bowler_stats[b.bowler]
        if b.is_legal:
            bowl["legal_balls"] += 1
        if b.extra_type in ("bye", "legbye"):
            bowl["runs"] += b.runs_off_bat
        else:
            bowl["runs"] += b.total_runs
        if b.is_wicket and b.wicket_kind != "run out":
            bowl["wickets"] += 1

    for st in innings_stats.values():
        st["overs"] = format_overs(st["legal_balls"])
        st["run_rate"] = compute_run_rate(st["runs"], st["legal_balls"])

    current_innings = max(innings_stats.keys()) if innings_stats else 1
    cur = innings_stats.get(
        current_innings,
        {
            "innings": 1,
            "batting_team": team_a,
            "bowling_team": team_b,
            "runs": 0,
            "wickets": 0,
            "legal_balls": 0,
            "extras": 0,
            "overs": "0.0",
            "run_rate": 0.0,
        },
    )

    last_ball = balls[-1] if balls else None
    current_over = (cur["legal_balls"] // 6) + 1

    return {
        "runs": cur["runs"],
        "wickets": cur["wickets"],
        "legal_balls": cur["legal_balls"],
        "overs": cur["overs"],
        "run_rate": cur["run_rate"],
        "current_innings": current_innings,
        "current_over": current_over,
        "batting_team": cur["batting_team"],
        "bowling_team": cur["bowling_team"],
        "last_seq": last_ball.seq if last_ball else 0,
        "current_batter": last_ball.batter if last_ball else None,
        "current_non_striker": last_ball.non_striker if last_ball else None,
        "current_bowler": last_ball.bowler if last_ball else None,
        "innings_breakdown": list(innings_stats.values()),
        "batters": [
            {"name": k, **v}
            for k, v in sorted(batter_stats.items(), key=lambda x: (-x[1]["runs"], x[1]["balls"]))
        ],
        "bowlers": [
            {"name": k, "overs": format_overs(v["legal_balls"]), **v}
            for k, v in sorted(bowler_stats.items(), key=lambda x: (-x[1]["wickets"], x[1]["runs"]))
        ],
    }
