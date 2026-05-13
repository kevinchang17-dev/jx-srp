"""安全相關工具：JWT 簽發 / 驗證、密碼雜湊（argon2 優先、bcrypt fallback）。"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Literal

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

# 密碼雜湊：預設 argon2，bcrypt 作為 fallback / 既存帳號相容
pwd_context = CryptContext(
    schemes=["argon2", "bcrypt"],
    deprecated="auto",
    argon2__rounds=3,
    argon2__memory_cost=65536,
    argon2__parallelism=2,
)


# ---------- 密碼 ----------
def hash_password(password: str) -> str:
    """雜湊密碼（預設 argon2）。"""
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    """驗證密碼，支援 argon2 / bcrypt。"""
    try:
        return pwd_context.verify(plain, hashed)
    except Exception:
        return False


def needs_rehash(hashed: str) -> bool:
    """若雜湊使用過時演算法或參數，回傳 True，建議更新。"""
    return pwd_context.needs_update(hashed)


# ---------- JWT ----------
TokenType = Literal["access", "refresh"]


def _create_token(
    subject: str,
    token_type: TokenType,
    ttl_seconds: int,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    now = datetime.now(tz=timezone.utc)
    payload: dict[str, Any] = {
        "sub": str(subject),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=ttl_seconds)).timestamp()),
        "type": token_type,
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def create_access_token(
    subject: str, extra_claims: dict[str, Any] | None = None
) -> str:
    return _create_token(subject, "access", settings.JWT_ACCESS_TTL, extra_claims)


def create_refresh_token(
    subject: str, extra_claims: dict[str, Any] | None = None
) -> str:
    return _create_token(subject, "refresh", settings.JWT_REFRESH_TTL, extra_claims)


def decode_token(token: str, expected_type: TokenType | None = None) -> dict[str, Any]:
    """解碼並驗證 JWT。失敗會拋 JWTError。"""
    payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    if expected_type and payload.get("type") != expected_type:
        raise JWTError(f"Invalid token type: expected {expected_type}, got {payload.get('type')}")
    return payload
