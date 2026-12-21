import asyncio
import json
import logging
import os
from collections import defaultdict
from typing import Any
from fastapi import WebSocket
import redis.asyncio as aioredis
from sqlalchemy import select
from app.config import get_settings
from app.db import AsyncSessionLocal
from app.models import Ball
from app.schemas import BallOut

logger = logging.getLogger(__name__)
settings = get_settings()


class WebSocketHub:
    """
    Manages WebSocket connections per match with Redis Pub/Sub fan-out (G1)
    and ordered seq-based replay on reconnect (M3).
    """

    def __init__(self) -> None:
        self.rooms: dict[str, set[WebSocket]] = defaultdict(set)
        self._replaying: dict[WebSocket, list[str]] = {}
        self.redis: aioredis.Redis | None = None
        self.pubsub_task: asyncio.Task | None = None
        self._lock = asyncio.Lock()

    async def start(self) -> None:
        try:
            self.redis = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
            await self.redis.ping()
            if not os.environ.get("VERCEL"):
                self.pubsub_task = asyncio.create_task(self._listen_redis())
                logger.info("WebSocketHub connected to Redis Pub/Sub at %s", settings.REDIS_URL)
        except Exception as exc:
            logger.warning("Redis unavailable (%s); running WebSocketHub in local-only mode", exc)
            self.redis = None

    async def stop(self) -> None:
        if self.pubsub_task:
            self.pubsub_task.cancel()
            try:
                await self.pubsub_task
            except asyncio.CancelledError:
                pass
        if self.redis:
            await self.redis.aclose()

    async def _listen_redis(self) -> None:
        if not self.redis:
            return
        pubsub = self.redis.pubsub()
        await pubsub.psubscribe("match:*")
        try:
            async for message in pubsub.listen():
                if message["type"] == "pmessage":
                    channel: str = message["channel"]
                    match_id = channel.split("match:", 1)[1]
                    payload = message["data"]
                    await self._fanout_local(match_id, payload)
        except asyncio.CancelledError:
            await pubsub.punsubscribe("match:*")
            await pubsub.aclose()
            raise

    async def _fanout_local(self, match_id: str, payload_str: str) -> None:
        sockets = list(self.rooms.get(match_id, ()))
        if not sockets:
            return

        async def _send(ws: WebSocket) -> WebSocket | None:
            if ws in self._replaying:
                self._replaying[ws].append(payload_str)
                return None
            try:
                await ws.send_text(payload_str)
                return None
            except Exception:
                return ws

        results = await asyncio.gather(*(_send(ws) for ws in sockets))
        dead = [ws for ws in results if ws is not None]
        if dead:
            async with self._lock:
                room = self.rooms.get(match_id)
                if room:
                    for ws in dead:
                        room.discard(ws)

    async def broadcast(self, match_id: str, payload: dict[str, Any]) -> None:
        payload_str = json.dumps(payload, default=str)
        if self.redis:
            try:
                await self.redis.publish(f"match:{match_id}", payload_str)
                return
            except Exception as exc:
                logger.warning("Redis publish failed (%s); falling back to local fanout", exc)
        await self._fanout_local(match_id, payload_str)

    async def connect_and_replay(self, ws: WebSocket, match_id: str, since: int = 0) -> None:
        await ws.accept()
        async with self._lock:
            self._replaying[ws] = []
            self.rooms[match_id].add(ws)

        last_replayed_seq = since
        try:
            async with AsyncSessionLocal() as session:
                stmt = (
                    select(Ball)
                    .where(Ball.match_id == match_id, Ball.seq > since)
                    .order_by(Ball.seq.asc())
                )
                result = await session.execute(stmt)
                missed_balls = result.scalars().all()

            for ball in missed_balls:
                ball_payload = BallOut.model_validate(ball).model_dump(mode="json")
                await ws.send_text(json.dumps(ball_payload, default=str))
                last_replayed_seq = max(last_replayed_seq, ball.seq)

            # Flush any live messages buffered during replay, deduplicating balls <= last_replayed_seq
            async with self._lock:
                buffered = self._replaying.pop(ws, [])
            for raw in buffered:
                try:
                    data = json.loads(raw)
                    if data.get("type") == "ball" and int(data.get("seq", 0)) <= last_replayed_seq:
                        continue
                except Exception:
                    pass
                await ws.send_text(raw)
        except Exception:
            async with self._lock:
                self._replaying.pop(ws, None)
                self.rooms[match_id].discard(ws)
            raise

    async def disconnect(self, ws: WebSocket, match_id: str) -> None:
        async with self._lock:
            self._replaying.pop(ws, None)
            room = self.rooms.get(match_id)
            if room:
                room.discard(ws)


ws_hub = WebSocketHub()
