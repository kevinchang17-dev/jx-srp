"""Celery beat 入口。

啟動方式：
    celery -A app.scheduler.celery_app beat --loglevel=INFO
"""
from __future__ import annotations

from app.core.logging import configure_logging
from app.tasks.celery_app import celery_app

configure_logging()

__all__ = ["celery_app"]


if __name__ == "__main__":  # pragma: no cover
    # 以子程序方式啟動 beat
    celery_app.start(argv=["beat", "--loglevel=INFO"])
