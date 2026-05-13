"""健康檢查端點：
- GET /health：存活檢查（liveness），永遠 200。
- GET /ready ：就緒檢查（readiness），檢查 DB 與 Redis；不可用時回 503，但不 crash。
"""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.database import check_db_connection
from app.core.logging import get_logger

router = APIRouter()
logger = get_logger(__name__)


@router.get("/health", summary="存活檢查")
async def health() -> dict[str, Any]:
    """容器存活檢查，回傳基本資訊。"""
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
    }


async def _check_redis() -> bool:
    """檢查 Redis 連線。失敗回 False，不 raise。"""
    try:
        import redis.asyncio as redis  # 延遲匯入避免測試環境缺套件即 crash

        client = redis.from_url(settings.REDIS_URL, socket_timeout=2)
        try:
            pong = await client.ping()
            return bool(pong)
        finally:
            await client.aclose()
    except Exception as exc:
        logger.warning("redis_check_failed", error=str(exc))
        return False


@router.get("/ready", summary="就緒檢查")
async def ready() -> JSONResponse:
    """檢查 DB / Redis；任一不通回 503。即使依賴 crash，仍會回 JSON 而不擲例外。"""
    checks: dict[str, bool] = {}

    try:
        checks["database"] = await check_db_connection()
    except Exception as exc:
        logger.warning("db_check_failed", error=str(exc))
        checks["database"] = False

    try:
        checks["redis"] = await _check_redis()
    except Exception as exc:
        logger.warning("redis_check_exception", error=str(exc))
        checks["redis"] = False

    all_ok = all(checks.values())
    status_code = status.HTTP_200_OK if all_ok else status.HTTP_503_SERVICE_UNAVAILABLE
    return JSONResponse(
        status_code=status_code,
        content={"status": "ok" if all_ok else "degraded", "checks": checks},
    )
