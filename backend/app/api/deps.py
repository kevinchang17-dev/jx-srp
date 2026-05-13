"""FastAPI 依賴注入：DB session、目前使用者、權限檢查等。"""
from __future__ import annotations

from typing import Annotated, Any

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.exceptions import UnauthorizedError
from app.core.security import decode_token

# 路徑指向之後 M1 認證模組將提供的 token endpoint
oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_PREFIX}/auth/login",
    auto_error=False,
)

DbSession = Annotated[AsyncSession, Depends(get_db)]


async def get_token_payload(
    token: Annotated[str | None, Depends(oauth2_scheme)],
) -> dict[str, Any]:
    """解析並驗證 access token，回傳 payload。"""
    if not token:
        raise UnauthorizedError("Missing authentication token")
    try:
        return decode_token(token, expected_type="access")
    except JWTError as exc:
        raise UnauthorizedError("Invalid or expired token") from exc


async def get_current_user(
    payload: Annotated[dict[str, Any], Depends(get_token_payload)],
    db: DbSession,
) -> dict[str, Any]:
    """取得目前使用者。
    M1 認證模組完成後將改為查詢 User model 並回傳實體；
    目前骨架階段先回傳 payload。
    """
    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedError("Invalid token payload")
    # TODO: M1 上線後改為 await user_repository.get(db, user_id)
    return {"id": user_id, "claims": payload}


CurrentUser = Annotated[dict[str, Any], Depends(get_current_user)]
