from collections import defaultdict
from typing import Any


def format_overs(legal_balls: int) -> str:
    return f"{legal_balls // 6}.{legal_balls % 6}"


def compute_run_rate(total_runs: int, legal_balls: int) -> float:
    if legal_balls <= 0:
        return 0.0
    return round((total_runs * 6.0) / legal_balls, 2)


def compute_scoreboard(balls: list[Any], team_a: str = "IND", team_b: str = "AUS", overs_per_innings: int = 5) -> dict[str, Any]:
    """
    Compute full cricket scoreboard, win probability, partnership, pressure index,
    and over-by-over Manhattan breakdown strictly from persisted ball records.
    """
    innings_stats: dict[int, dict[str, Any]] = {}
    batter_stats: dict[str, dict[str, Any]] = defaultdict(lambda: {"runs": 0, "balls": 0, "fours": 0, "sixes": 0, "out": False})
    bowler_stats: dict[str, dict[str, Any]] = defaultdict(lambda: {"legal_balls": 0, "runs": 0, "wickets": 0})
    over_map: dict[tuple[int, int], dict[str, int]] = defaultdict(lambda: {"runs": 0, "wickets": 0})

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

        ov_entry = over_map[(inn, b.over_num)]
        ov_entry["runs"] += b.total_runs
        if b.is_wicket:
            ov_entry["wickets"] += 1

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

    cur_balls = [b for b in balls if b.innings == current_innings]
    last_ball = balls[-1] if balls else None
    current_over = (cur["legal_balls"] // 6) + 1

    # Partnership since last wicket in current innings
    part_runs = 0
    part_balls = 0
    for b in reversed(cur_balls):
        if b.is_wicket:
            break
        part_runs += b.total_runs
        if b.is_legal:
            part_balls += 1

    # Pressure index (0-100) from last 12 balls in current innings
    recent_12 = cur_balls[-12:]
    if recent_12:
        dots = sum(1 for b in recent_12 if b.total_runs == 0)
        wkts = sum(1 for b in recent_12 if b.is_wicket)
        pressure_index = min(100, int((dots / len(recent_12)) * 65 + wkts * 20))
    else:
        pressure_index = 25

    # Target & Required Run Rate (Innings 2)
    target = (innings_stats[1]["runs"] + 1) if current_innings == 2 and 1 in innings_stats else None
    max_balls = overs_per_innings * 6
    balls_remaining = max(0, max_balls - cur["legal_balls"])
    required_run_rate = (
        round(((target - cur["runs"]) * 6.0) / balls_remaining, 2)
        if target is not None and balls_remaining > 0 and target > cur["runs"]
        else 0.0
    )

    # Deterministic Win Probability (%)
    if current_innings == 1:
        par_rr = 8.0
        rr_diff = (cur["run_rate"] - par_rr) if cur["legal_balls"] > 0 else 0.0
        bat_prob = 50.0 + rr_diff * 3.5 - cur["wickets"] * 6.0
        team_a_prob = round(max(10.0, min(90.0, bat_prob)), 1)
    else:
        if target is not None and cur["runs"] >= target:
            team_b_prob = 99.0
        elif balls_remaining == 0 or cur["wickets"] >= 10:
            team_b_prob = 1.0
        else:
            rrr_diff = cur["run_rate"] - required_run_rate
            bat_prob = 50.0 + rrr_diff * 4.5 - cur["wickets"] * 5.0
            team_b_prob = max(5.0, min(95.0, bat_prob))
        team_a_prob = round(100.0 - team_b_prob, 1)

    over_breakdown = [
        {"over": ov, "runs": vals["runs"], "wickets": vals["wickets"]}
        for (inn, ov), vals in sorted(over_map.items())
        if inn == current_innings
    ]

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
        "target": target,
        "required_run_rate": required_run_rate,
        "partnership": {"runs": part_runs, "balls": part_balls},
        "pressure_index": pressure_index,
        "win_probability": {
            team_a: team_a_prob,
            team_b: round(100.0 - team_a_prob, 1),
        },
        "over_breakdown": over_breakdown,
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
