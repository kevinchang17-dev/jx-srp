"""共用 Pydantic schema：分頁、錯誤回應、通用列表回包。"""
from __future__ import annotations

from typing import Any, Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T")


class ORMBase(BaseModel):
    """所有 ORM 對應 schema 的基底，啟用 from_attributes。"""

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# ---------- 分頁 ----------
class PaginationParams(BaseModel):
    """查詢參數：頁碼 / 每頁筆數。"""

    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        return self.page_size


class PageMeta(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int

    @classmethod
    def build(cls, *, page: int, page_size: int, total: int) -> "PageMeta":
        total_pages = (total + page_size - 1) // page_size if page_size else 0
        return cls(page=page, page_size=page_size, total=total, total_pages=total_pages)


class Page(BaseModel, Generic[T]):
    """通用分頁回包。"""

    items: list[T]
    meta: PageMeta


# ---------- 錯誤 ----------
class ErrorDetail(BaseModel):
    code: str
    message: str
    details: dict[str, Any] = Field(default_factory=dict)


class ErrorResponse(BaseModel):
    error: ErrorDetail


# ---------- 通用回應 ----------
class Message(BaseModel):
    message: str
