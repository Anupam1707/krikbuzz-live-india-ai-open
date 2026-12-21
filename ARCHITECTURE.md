# Krikbuzz Live — Architecture & Design Decisions

## System Architecture

```mermaid
flowchart LR
    Client["Next.js Web/PWA Client (Vercel)"] -->|HTTPS /api/*| API["Python FastAPI"]
    Client -->|WSS /ws?matchId=...&since=...| WSHub["WebSocket Hub"]
    API --> PG["Supabase PostgreSQL"]
    API --> Redis["Redis (Pub/Sub + Rate Limit)"]
    Sim["Demo Ball Simulator (<= 2.5s)"] --> PG
    Sim --> Redis
    Redis -->|match:*| WSHub
    API -->|Async / Non-blocking| LLM["LLM (Gemini / Groq / OpenRouter)"]
```

> **Hosting Split**: Next.js is deployed on **Vercel** (with Supabase Postgres integration), while the **Python FastAPI** service (which holds persistent WebSocket connections and runs the infinite `demo` ball simulator) runs as a persistent container service pointing to the same **Supabase PostgreSQL** and **Redis** instances.

---

## Data Model (Supabase PostgreSQL)
Defined in `supabase/migrations/001_init.sql`:
- `users`: UUID PK, `email` (unique), `password_hash` (bcrypt), `name`, `role` (`'fan' | 'admin'`).
- `matches`: `id` (`'demo'`, etc.), teams, `overs_per_innings`, `status`, `current_innings`, `loop_count`.
- `balls`: `seq` (monotonically increasing per `match_id`, `UNIQUE(match_id, seq)`), `innings`, `over_num`, `ball_in_over`, `is_legal`, `extra_type`, `runs_off_bat`, `extras`, `total_runs`, `is_wicket`, `batter`, `bowler`, `commentary`. Indexed on `(match_id, seq)` for fast replay.
- `predictions`: `UNIQUE(match_id, user_id, innings, over_num)` enforces one prediction per fan per over at the database level.
- `chat_messages`: persisted match chat history.
- `innings_summaries`: 3-highlight summaries generated at the end of each innings.

---

## Key Walkthrough Questions

### 1. How does a reconnecting fan get missed balls?
1. The browser client (`MatchWsClient` in `frontend/src/lib/ws.ts`) tracks the highest `seq` it has received.
2. On disconnect, it reconnects with exponential backoff to `/ws?matchId=<id>&since=<last_seq>`.
3. On the server (`WebSocketHub.connect_and_replay` in `backend/app/ws_hub.py`):
   - It places the socket in a per-socket `_replaying` buffer so any live balls arriving during DB catch-up are queued rather than sent out of order.
   - It queries `SELECT * FROM balls WHERE match_id = $1 AND seq > $2 ORDER BY seq ASC` using the `(match_id, seq)` index and streams them in order.
   - It flushes the `_replaying` buffer, deduplicating any `ball` frame with `seq <= last_replayed_seq`, before switching the socket to normal live fan-out.

### 2. How do you stop the AI from inventing stats?
1. **Ask the Match (`M6b`)**: `ask_match()` in `backend/app/ai_service.py` first queries PostgreSQL and runs `compute_scoreboard()` to build an exact, verified JSON snapshot (score, overs, run rate, batters, bowlers). Only this JSON is passed to the LLM with a strict system prompt forbidding extrapolation and instructing it to refuse unanswerable questions (e.g., weather, toss). When no LLM key is configured, `_grounded_fallback_answer()` responds deterministically from the same computed stats.
2. **Live Commentary (`M6a`)**: `generate_ball_commentary()` receives only the single delivery's structured JSON and runs in a background `asyncio` task so it never blocks the `< 1s` WebSocket fan-out.

### 3. What breaks first at 100,000 fans? (Trade-offs & Scaling)
1. **Single-node WebSocket file descriptors & event-loop saturation**: One Python process fanning out JSON frames to 100k sockets in `asyncio.gather` will hit OS file-descriptor limits and CPU/serialization bottlenecks.
   - *Mitigation*: Scale horizontally behind an L4/L7 WebSocket load balancer using **Redis Pub/Sub** (already implemented in `ws_hub.py`) or a dedicated Rust/Go edge fan-out tier.
2. **Database connection pool & thundering-herd reconnects**: If 100k clients drop and reconnect simultaneously, 100k `SELECT ... WHERE seq > $2` queries will exhaust Postgres/Supabase connections.
   - *Mitigation*: Cache the last ~200 balls per match in a **Redis Sorted Set / Stream** (`ZRANGEBYSCORE`) so 99.9% of reconnect replays never touch PostgreSQL, and use PgBouncer/Supabase Transaction Pooler.
3. **Leaderboard aggregation**: `GROUP BY` over `predictions` on every ball will slow down under heavy write load.
   - *Mitigation*: Maintain a **Redis Sorted Set (`ZINCRBY`)** for live leaderboard reads and persist to Postgres asynchronously.
