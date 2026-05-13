"""所有 ORM model 匯入點。
M1 之後新增的 model 請在此 import，以便 Alembic autogenerate 偵測。
"""
from app.models.base import TimestampMixin, UUIDPrimaryKey  # noqa: F401

# TODO: 之後新增：
# from app.models.user import User  # noqa: F401
