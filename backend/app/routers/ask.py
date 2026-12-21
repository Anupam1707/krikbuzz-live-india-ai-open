from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.ai_service import ask_match
from app.db import get_db
from app.models import Match
from app.schemas import AskRequest, AskResponse

router = APIRouter(prefix="/api/matches", tags=["ask"])


@router.post("/{match_id}/ask", response_model=AskResponse)
async def ask_the_match(
    match_id: str,
    payload: AskRequest,
    db: AsyncSession = Depends(get_db),
) -> AskResponse:
    match = await db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")

    answer = await ask_match(db, match_id, payload.question)
    return AskResponse(answer=answer)
