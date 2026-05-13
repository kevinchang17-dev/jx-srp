"""Celery worker 入口。

啟動方式：
    celery -A app.worker.celery_app worker --loglevel=INFO
或：
    celery -A app.tasks.celery_app worker --loglevel=INFO
"""
from __future__ import annotations

from app.core.logging import configure_logging
from app.tasks.celery_app import celery_app

# 啟動時設定 structlog
configure_logging()

__all__ = ["celery_app"]


if __name__ == "__main__":  # pragma: no cover
    celery_app.start()
