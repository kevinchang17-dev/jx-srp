"""v1 主路由：聚合各業務模組路由。
之後 M1 ~ M10 模組新增的 router 皆於此 include。
"""
from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import health

api_router = APIRouter()

# 健康檢查
api_router.include_router(health.router, tags=["health"])

# TODO: M1 ~ M10 之後在此加入：
# api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
# api_router.include_router(users.router, prefix="/users", tags=["users"])
# ...
