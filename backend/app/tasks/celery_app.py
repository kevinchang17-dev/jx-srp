"""Celery 應用：broker = Redis、result_backend = Redis、含 beat schedule。"""
from __future__ import annotations

from celery import Celery
from celery.schedules import crontab

from app.core.config import settings

celery_app = Celery(
    "jx_srp",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=[
        # M1+ 加入新 task 模組於此
        # "app.tasks.notifications",
    ],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Taipei",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    broker_connection_retry_on_startup=True,
    result_expires=60 * 60 * 24,  # 1 day
)

# ---------- Beat schedule ----------
# 範例：每天 09:00 掃描需發送的滿意度調查
celery_app.conf.beat_schedule = {
    "survey-dispatch-scan": {
        "task": "app.tasks.surveys.scan_and_dispatch",
        "schedule": crontab(hour=9, minute=0),
        "options": {"queue": "default"},
    },
}
