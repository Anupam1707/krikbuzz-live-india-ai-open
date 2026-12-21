import time
from collections import defaultdict, deque
import redis.asyncio as aioredis


class ChatRateLimiter:
    """Sliding window rate limiter: max 5 messages per 10 seconds per (user_id, match_id)."""

    def __init__(self, max_requests: int = 5, window_seconds: int = 10) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._memory: dict[str, deque[float]] = defaultdict(deque)

    async def allow(self, key: str, redis_client: aioredis.Redis | None = None) -> bool:
        now = time.time()
        window_start = now - self.window_seconds

        if redis_client is not None:
            try:
                rkey = f"rl:chat:{key}"
                pipe = redis_client.pipeline()
                pipe.zremrangebyscore(rkey, 0, window_start)
                pipe.zcard(rkey)
                pipe.zadd(rkey, {f"{now}": now})
                pipe.expire(rkey, self.window_seconds + 1)
                _, count, _, _ = await pipe.execute()
                return int(count) < self.max_requests
            except Exception:
                pass

        q = self._memory[key]
        while q and q[0] <= window_start:
            q.popleft()
        if len(q) >= self.max_requests:
            return False
        q.append(now)
        return True


chat_rate_limiter = ChatRateLimiter(max_requests=5, window_seconds=10)
