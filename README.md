# Krikbuzz Live — Real-Time AI Cricket Match Centre

A mobile-first, real-time cricket match centre (**The Raw Pavilion** — Daylight Editorial Brutalist UI) built with **Python (FastAPI)**, **Supabase (PostgreSQL)**, **Redis Pub/Sub**, and **Next.js (TypeScript + Tailwind CSS)**.

- **Live App (Incognito-ready)**: https://krikbuzz-live-india-ai-open.vercel.app
- **Backend Health Check**: https://krikbuzz-live-india-ai-open-hfm3.onrender.com/api/health

---

## Quick Start (Local Docker)

```bash
cp .env.example .env
docker compose up --build
```

- **Web App (Incognito-ready)**: http://localhost:3000 (automatically loads the always-live `demo` match)
- **FastAPI Docs**: http://localhost:8000/docs
- **Health Check**: `GET http://localhost:8000/api/health` → `{"status": "ok"}`

### Local Development (Without Docker for App Processes)
1. Start Postgres + Redis: `docker compose up -d postgres redis`
2. Backend:
   ```bash
   cd backend
   python3 -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
3. Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## Deploying to Vercel + Supabase + Python Host

1. **Supabase (PostgreSQL)**:
   - Run [supabase/migrations/001_init.sql](supabase/migrations/001_init.sql) in the Supabase SQL Editor (or let FastAPI auto-create tables on startup).
   - Copy your Supabase Postgres connection string (both Direct `:5432` and Transaction Pooler `:6543?pgbouncer=true` are supported automatically by `backend/app/config.py`).
2. **Python Backend (Render / Railway / Fly.io)**:
   - Deploy `backend/` using `backend/Dockerfile`.
   - Set `DATABASE_URL` (Supabase), `REDIS_URL` (Upstash/Redis), `JWT_SECRET`, `SIMULATOR_ENABLED=true`, and your LLM key (`GEMINI_API_KEY` / `GROQ_API_KEY`).
3. **Next.js Frontend (Vercel)**:
   - Import the repo in Vercel and set **Root Directory** to `frontend`.
   - Set `NEXT_PUBLIC_API_URL=https://<your-backend-domain>` and `NEXT_PUBLIC_WS_URL=wss://<your-backend-domain>` (and optionally `BACKEND_INTERNAL_URL=https://<your-backend-domain>` for `/api/*` rewrites).

---

## Environment Variables
See [.env.example](.env.example) for all variables (`DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `GEMINI_API_KEY` / `GROQ_API_KEY` / `OPENROUTER_API_KEY`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`).

---

## Test Logins (Seeded on Startup)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@krikbuzz.live` | `AdminPass123!` |
| **Fan** | `fan@krikbuzz.live` | `FanPass123!` |

*(You can also create new fan accounts via `POST /api/auth/signup` or `/auth` in the UI.)*

---

## Feature Status

| ID | Feature | Status |
|---|---|---|
| M1 | Auth & server-enforced roles (`fan`, `admin`) | Implemented |
| M2 | Sequenced live feed & exact legal-ball scoreboard | Implemented |
| M3 | WebSocket `< 1s` fan-out & `since=<seq>` reconnect replay | Implemented |
| M4 | Over predictions (`0-5`, `6-10`, `11+`), locking, 10/3 scoring, leaderboard | Implemented |
| M5 | Realtime fan chat, 5 msgs / 10s rate limit (429), AI moderation (422) | Implemented |
| M6 | Non-blocking AI ball commentary & grounded "Ask the match" Q&A | Implemented |
| M7 | Mobile-first responsive UI, loading/empty/error states, accessibility | Implemented |
| G1 | Redis Pub/Sub multi-instance WebSocket fan-out | Implemented |
| G2 | AI innings summary with 3 highlights | Implemented |
| Bonus | Offline PWA scorecard cache, Wicket Web Notifications, Voice Q&A | Implemented |

---

## Running Tests

```bash
cd backend
pytest -v
```

---

## AI Usage Log
- Built with AI-assisted coding (Antigravity) for scaffolding FastAPI routers, SQLAlchemy models, Next.js components, and pytest suites.
- All cricket scoring math, WebSocket replay buffering, rate limiting, and AI anti-hallucination guardrails were reviewed and verified with automated unit, contract, and 50-client load tests.
