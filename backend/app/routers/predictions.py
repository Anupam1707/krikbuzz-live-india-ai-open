from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from app.auth import get_current_user
from app.db import get_db
from app.models import Ball, Match, Prediction, User
from app.predictions import is_over_locked
from app.schemas import PredictionOut, PredictionRequest

router = APIRouter(prefix="/api/matches", tags=["predictions"])


@router.get("/{match_id}/predictions/me")
async def get_my_predictions(
    match_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(
        select(Prediction)
        .where(Prediction.match_id == match_id, Prediction.user_id == user.id)
        .order_by(Prediction.innings.asc(), Prediction.over_num.asc())
    )
    preds = [PredictionOut.model_validate(p).model_dump(mode="json") for p in res.scalars().all()]
    return {"predictions": preds}


@router.post("/{match_id}/predictions", status_code=status.HTTP_201_CREATED)
async def create_prediction(
    match_id: str,
    payload: PredictionRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    match = await db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")

    if payload.innings < match.current_innings:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Innings already completed")

    balls_res = await db.execute(
        select(Ball).where(Ball.match_id == match_id, Ball.innings == payload.innings)
    )
    inn_balls = list(balls_res.scalars().all())
    if is_over_locked(inn_balls, payload.over):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Over {payload.over} is already locked",
        )

    pred = Prediction(
        match_id=match_id,
        user_id=user.id,
        innings=payload.innings,
        over_num=payload.over,
        bucket=payload.bucket,
    )
    db.add(pred)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already submitted a prediction for this over",
        )
    await db.refresh(pred)
    return {"prediction": PredictionOut.model_validate(pred).model_dump(mode="json")}
