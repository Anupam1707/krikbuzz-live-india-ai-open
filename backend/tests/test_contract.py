import os
import uuid
import pytest
import pytest_asyncio
from asgi_lifespan import LifespanManager
from httpx import ASGITransport, AsyncClient

os.environ.setdefault("SIMULATOR_ENABLED", "false")

from app.config import get_settings
from app.main import app

settings = get_settings()


@pytest_asyncio.fixture
async def client():
    async with LifespanManager(app):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            yield ac


@pytest.mark.asyncio
async def test_health(client: AsyncClient):
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


@pytest.mark.asyncio
async def test_full_contract_flow(client: AsyncClient):
    # 1. Signup fan
    email = f"fan_{uuid.uuid4().hex[:8]}@test.com"
    signup = await client.post(
        "/api/auth/signup",
        json={"email": email, "password": "Password123!", "name": "Test Fan"},
    )
    assert signup.status_code == 201
    fan_token = signup.json()["token"]
    assert signup.json()["user"]["role"] == "fan"

    # 2. Login admin
    admin_login = await client.post(
        "/api/auth/login",
        json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["token"]
    assert admin_login.json()["user"]["role"] == "admin"

    # 3. Fan cannot simulate (403)
    forbid = await client.post(
        "/api/matches/demo/simulate",
        headers={"Authorization": f"Bearer {fan_token}"},
    )
    assert forbid.status_code == 403

    # 4. Admin simulates a ball (201)
    sim = await client.post(
        "/api/matches/demo/simulate",
        json={"runs_off_bat": 4},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert sim.status_code == 201
    seq = sim.json()["ball"]["seq"]
    assert seq >= 1

    # 5. Matches & balls?since=
    matches_res = await client.get("/api/matches")
    assert matches_res.status_code == 200
    assert any(m["id"] == "demo" for m in matches_res.json()["matches"])

    balls_res = await client.get(f"/api/matches/demo/balls?since={seq - 1}")
    assert balls_res.status_code == 200
    assert len(balls_res.json()["balls"]) >= 1

    # 6. Predictions (valid + duplicate conflict)
    match_data = (await client.get("/api/matches/demo")).json()
    inn = match_data["scoreboard"]["current_innings"]
    future_over = match_data["scoreboard"]["current_over"] + 1

    pred1 = await client.post(
        "/api/matches/demo/predictions",
        json={"innings": inn, "over": future_over, "bucket": "6-10"},
        headers={"Authorization": f"Bearer {fan_token}"},
    )
    assert pred1.status_code == 201

    pred_dup = await client.post(
        "/api/matches/demo/predictions",
        json={"innings": inn, "over": future_over, "bucket": "11+"},
        headers={"Authorization": f"Bearer {fan_token}"},
    )
    assert pred_dup.status_code == 409

    lb = await client.get("/api/matches/demo/leaderboard")
    assert lb.status_code == 200
    assert "leaderboard" in lb.json()

    # 7. Chat moderation (422) & rate limit (429)
    bad_chat = await client.post(
        "/api/matches/demo/chat",
        json={"text": "You are an idiot"},
        headers={"Authorization": f"Bearer {fan_token}"},
    )
    assert bad_chat.status_code == 422

    for i in range(5):
        ok_chat = await client.post(
            "/api/matches/demo/chat",
            json={"text": f"Go India #{i}!"},
            headers={"Authorization": f"Bearer {fan_token}"},
        )
        assert ok_chat.status_code == 201

    rate_limited = await client.post(
        "/api/matches/demo/chat",
        json={"text": "6th message in 10s"},
        headers={"Authorization": f"Bearer {fan_token}"},
    )
    assert rate_limited.status_code == 429

    # 8. Ask the match
    ask = await client.post(
        "/api/matches/demo/ask",
        json={"question": "Who is the top scorer?"},
    )
    assert ask.status_code == 200
    assert "answer" in ask.json() and len(ask.json()["answer"]) > 0
