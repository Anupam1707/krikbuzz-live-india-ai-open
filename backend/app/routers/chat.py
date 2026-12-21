from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.ai_service import moderate_chat_message
from app.auth import get_current_user
from app.db import get_db
from app.models import ChatMessage, Match, User
from app.rate_limit import chat_rate_limiter
from app.schemas import ChatMessageOut, ChatRequest
from app.ws_hub import ws_hub

router = APIRouter(prefix="/api/matches", tags=["chat"])


@router.get("/{match_id}/chat")
async def get_chat_messages(
    match_id: str,
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
) -> dict:
    res = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.match_id == match_id)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
    )
    msgs = [ChatMessageOut.model_validate(m).model_dump(mode="json") for m in reversed(res.scalars().all())]
    return {"messages": msgs}


@router.post("/{match_id}/chat", status_code=status.HTTP_201_CREATED)
async def post_chat_message(
    match_id: str,
    payload: ChatRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    match = await db.get(Match, match_id)
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")

    allowed_rate = await chat_rate_limiter.allow(f"{match_id}:{user.id}", redis_client=ws_hub.redis)
    if not allowed_rate:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded: max 5 messages per 10 seconds",
        )

    clean_text = payload.text.strip()
    if not clean_text:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Message cannot be empty")

    allowed_mod, reason = await moderate_chat_message(clean_text)
    if not allowed_mod:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=reason or "Message blocked by moderation",
        )

    msg = ChatMessage(
        match_id=match_id,
        user_id=user.id,
        user_name=user.name,
        text=clean_text,
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)

    out = ChatMessageOut.model_validate(msg).model_dump(mode="json")
    await ws_hub.broadcast(match_id, out)
    return {"message": out}
