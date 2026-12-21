import asyncio
import json
import os
import socket
import threading
import time
import httpx
import pytest
import uvicorn
import websockets

os.environ.setdefault("SIMULATOR_ENABLED", "false")

from app.config import get_settings
from app.main import app

settings = get_settings()


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture(scope="module")
def live_server_url():
    port = _free_port()
    config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()

    base_http = f"http://127.0.0.1:{port}"
    for _ in range(50):
        try:
            r = httpx.get(f"{base_http}/api/health", timeout=0.5)
            if r.status_code == 200:
                break
        except Exception:
            time.sleep(0.1)

    yield port
    server.should_exit = True
    thread.join(timeout=5)


@pytest.mark.asyncio
async def test_50_ws_clients_fanout_under_1s_and_reconnect_replay(live_server_url: int):
    port = live_server_url
    base_http = f"http://127.0.0.1:{port}"
    ws_url = f"ws://127.0.0.1:{port}/ws?matchId=demo&since=999999"

    async with httpx.AsyncClient(base_url=base_http) as client:
        login = await client.post(
            "/api/auth/login",
            json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD},
        )
        assert login.status_code == 200
        admin_token = login.json()["token"]

        # Connect 50 concurrent WebSocket clients
        clients = await asyncio.gather(*[websockets.connect(ws_url) for _ in range(50)])
        try:
            t0 = time.perf_counter()
            sim = await client.post(
                "/api/matches/demo/simulate",
                json={"runs_off_bat": 6},
                headers={"Authorization": f"Bearer {admin_token}"},
            )
            assert sim.status_code == 201
            expected_seq = sim.json()["ball"]["seq"]

            async def _wait_for_ball(ws):
                while True:
                    raw = await asyncio.wait_for(ws.recv(), timeout=1.5)
                    data = json.loads(raw)
                    if data.get("type") == "ball" and data.get("seq") == expected_seq:
                        return data

            received = await asyncio.gather(*[_wait_for_ball(ws) for ws in clients])
            elapsed = time.perf_counter() - t0
            assert len(received) == 50
            assert elapsed < 1.0, f"Fan-out took {elapsed:.3f}s (>= 1.0s)"
        finally:
            await asyncio.gather(*[ws.close() for ws in clients])

        # Reconnect replay test: simulate 3 balls while disconnected, then reconnect with since=expected_seq
        seqs = []
        for _ in range(3):
            r = await client.post(
                "/api/matches/demo/simulate",
                json={"runs_off_bat": 1},
                headers={"Authorization": f"Bearer {admin_token}"},
            )
            assert r.status_code == 201
            seqs.append(r.json()["ball"]["seq"])

        async with websockets.connect(f"ws://127.0.0.1:{port}/ws?matchId=demo&since={expected_seq}") as ws:
            replayed = []
            for _ in range(3):
                msg = json.loads(await asyncio.wait_for(ws.recv(), timeout=2.0))
                if msg.get("type") == "ball":
                    replayed.append(msg["seq"])
            assert replayed == seqs
