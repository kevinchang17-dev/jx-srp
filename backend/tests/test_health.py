"""健康檢查端點測試。"""
from __future__ import annotations

import pytest
from httpx import AsyncClient

from app.core.config import settings


@pytest.mark.asyncio
async def test_health_returns_ok(client: AsyncClient) -> None:
    resp = await client.get(f"{settings.API_V1_PREFIX}/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["service"] == settings.APP_NAME
    assert "version" in data


@pytest.mark.asyncio
async def test_ready_does_not_crash_when_dependencies_unreachable(
    client: AsyncClient,
) -> None:
    """即使 DB / Redis 連不上，ready 也必須回傳 JSON（200 或 503），不可拋例外。"""
    resp = await client.get(f"{settings.API_V1_PREFIX}/ready")
    assert resp.status_code in (200, 503)
    data = resp.json()
    assert "status" in data
    assert "checks" in data
    assert set(data["checks"].keys()) == {"database", "redis"}
