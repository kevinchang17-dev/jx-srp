"""FastAPI 應用工廠：CORS、例外處理、路由掛載、健康檢查。"""
from __future__ import annotations

from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging, get_logger


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """應用生命週期：啟動 / 關閉。"""
    configure_logging()
    logger = get_logger(__name__)
    logger.info(
        "app_starting",
        env=settings.ENVIRONMENT,
        version=settings.APP_VERSION,
    )
    try:
        yield
    finally:
        logger.info("app_shutting_down")
        # 關閉 DB 引擎
        from app.core.database import engine

        await engine.dispose()


def create_app() -> FastAPI:
    """應用工廠。"""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # ---------- CORS ----------
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ---------- 例外處理 ----------
    register_exception_handlers(app)

    # ---------- 路由 ----------
    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    return app


app = create_app()
