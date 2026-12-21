from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import Ball, Prediction

BUCKET_ORDER = ["0-5", "6-10", "11+"]


def runs_to_bucket(runs: int) -> str:
    if runs <= 5:
        return "0-5"
    if runs <= 10:
        return "6-10"
    return "11+"


def score_prediction(predicted_bucket: str, actual_bucket: str) -> int:
    if predicted_bucket == actual_bucket:
        return 10
    p_idx = BUCKET_ORDER.index(predicted_bucket)
    a_idx = BUCKET_ORDER.index(actual_bucket)
    if abs(p_idx - a_idx) == 1:
        return 3
    return 0


def is_over_locked(balls_in_innings: list[Ball], target_over: int) -> bool:
    """An over is locked once its first delivery (over_num >= target_over) has been bowled."""
    return any(b.over_num >= target_over for b in balls_in_innings)


async def score_completed_over(db: AsyncSession, match_id: str, innings: int, over_num: int) -> None:
    """Compute runs in (innings, over_num) and award 10 / 3 / 0 points to pending predictions."""
    balls_res = await db.execute(
        select(Ball).where(
            Ball.match_id == match_id,
            Ball.innings == innings,
            Ball.over_num == over_num,
        )
    )
    over_balls = balls_res.scalars().all()
    if not over_balls:
        return

    over_runs = sum(b.total_runs for b in over_balls)
    actual_bucket = runs_to_bucket(over_runs)

    preds_res = await db.execute(
        select(Prediction).where(
            Prediction.match_id == match_id,
            Prediction.innings == innings,
            Prediction.over_num == over_num,
            Prediction.points_awarded.is_(None),
        )
    )
    for pred in preds_res.scalars().all():
        pred.points_awarded = score_prediction(pred.bucket, actual_bucket)
