import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.db import init_db
from app.routers import ask, auth, chat, health, matches, predictions
from app.simulator import run_demo_simulator
from app.ws_hub import ws_hub

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    await ws_hub.start()
    sim_task: asyncio.Task | None = None
    if settings.SIMULATOR_ENABLED:
        sim_task = asyncio.create_task(run_demo_simulator())
    try:
        yield
    finally:
        if sim_task:
            sim_task.cancel()
            try:
                await sim_task
            except asyncio.CancelledError:
                pass
        await ws_hub.stop()


app = FastAPI(title="Krikbuzz Live API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(matches.router)
app.include_router(predictions.router)
app.include_router(chat.router)
app.include_router(ask.router)


@app.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    matchId: str = Query("demo"),
    since: int = Query(0, ge=0),
) -> None:
    await ws_hub.connect_and_replay(websocket, match_id=matchId, since=since)
    try:
        while True:
            # Keep connection alive; ignore client pings/messages
            await websocket.receive_text()
    except WebSocketDisconnect:
        await ws_hub.disconnect(websocket, match_id=matchId)
    except Exception:
        await ws_hub.disconnect(websocket, match_id=matchId)
