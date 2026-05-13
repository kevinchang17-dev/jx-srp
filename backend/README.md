# JX SRP 後端服務

滿意度回饋平台（Satisfaction Response Platform）後端，採 FastAPI + SQLAlchemy 2.x（async）+ Celery 架構。

## 快速開始

### 1. 環境準備

需要 Python 3.11+、PostgreSQL 14+、Redis 6+。

```bash
# 複製環境變數範例
cp .env.example .env
# 編輯 .env 填入 DATABASE_URL、REDIS_URL、JWT_SECRET 等
```

### 2. 安裝依賴

兩種方式擇一：

```bash
# 方式 A：使用 uv（推薦）
uv sync

# 方式 B：使用 pip
python -m venv .venv
source .venv/bin/activate          # Windows 用 .venv\Scripts\activate
pip install -e ".[dev]"
```

### 3. 資料庫初始化

```bash
# 建立第一個 migration（首次）
alembic revision --autogenerate -m "init"

# 套用 migration
alembic upgrade head
```

### 4. 啟動服務

```bash
# API 服務
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Celery worker（另開一個終端機）
celery -A app.tasks.celery_app worker --loglevel=INFO

# Celery beat 排程器（另開一個終端機）
celery -A app.tasks.celery_app beat --loglevel=INFO
```

或使用 Docker：

```bash
docker build -t jx-srp-backend .
docker run --rm -p 8000:8000 --env-file .env jx-srp-backend
```

進入 <http://localhost:8000/docs> 即可查看 Swagger UI。

## 常用指令

| 指令 | 用途 |
|------|------|
| `uvicorn app.main:app --reload` | 啟動開發伺服器 |
| `alembic revision --autogenerate -m "msg"` | 產生 migration |
| `alembic upgrade head` | 套用所有 migration |
| `alembic downgrade -1` | 回退一個版本 |
| `celery -A app.tasks.celery_app worker -l INFO` | 啟動 worker |
| `celery -A app.tasks.celery_app beat -l INFO` | 啟動排程器 |
| `pytest` | 執行測試 |
| `pytest --cov=app --cov-report=html` | 測試 + 覆蓋率報告 |
| `ruff check .` / `ruff check --fix .` | Lint |
| `black .` | 格式化 |
| `mypy app` | 型別檢查 |

## 資料夾結構

```
backend/
├── alembic/                Alembic migrations
│   ├── env.py              async 版的 env
│   ├── script.py.mako      migration 樣板
│   └── versions/           實際 migration 檔
├── app/
│   ├── main.py             FastAPI app 工廠
│   ├── worker.py           Celery worker 入口
│   ├── scheduler.py        Celery beat 入口
│   ├── core/               設定、DB、安全、日誌、例外
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── security.py
│   │   ├── logging.py
│   │   └── exceptions.py
│   ├── api/
│   │   ├── deps.py         共用依賴注入
│   │   └── v1/
│   │       ├── router.py   v1 主路由聚合
│   │       └── endpoints/  各 endpoint
│   ├── models/             SQLAlchemy ORM
│   ├── schemas/            Pydantic schema
│   ├── services/           商業邏輯層
│   ├── repositories/       資料存取層
│   └── tasks/              Celery 任務
│       └── celery_app.py
├── tests/                  pytest 測試
├── pyproject.toml          專案設定
├── alembic.ini             Alembic 設定
├── pytest.ini              pytest 設定
├── Dockerfile              多階段映像檔
└── .env.example            環境變數範例
```

## 模組規劃（M1 ~ M10）

後續業務模組將陸續加入 `app/api/v1/endpoints/`、`app/services/`、`app/models/`：

- M1 認證與使用者
- M2 組織與權限
- M3 問卷模板
- M4 派送與回收
- M5 答卷與計分
- M6 報表與儀表板
- M7 通知中心（Email / SES）
- M8 檔案上傳（S3）
- M9 稽核與匯出
- M10 LINE 整合
