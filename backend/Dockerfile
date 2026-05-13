# JX SRP Backend - 多階段建置 Dockerfile
# Builder 階段：安裝依賴 + 編譯
# Runtime 階段：精簡執行環境

# ====== Stage 1: builder ======
FROM python:3.14-slim AS builder

ENV PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /build

# 系統依賴：psycopg / argon2 / bcrypt 編譯所需
RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential \
        libpq-dev \
        curl \
    && rm -rf /var/lib/apt/lists/*

# 先複製依賴宣告以利 Docker layer cache
COPY pyproject.toml ./
COPY README.md ./

# 建立虛擬環境
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# 安裝專案依賴（不含 dev）
RUN pip install --upgrade pip && \
    pip install --no-cache-dir .

# ====== Stage 2: runtime ======
FROM python:3.14-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    APP_HOME=/app

# 執行期所需的 runtime libs
RUN apt-get update && apt-get install -y --no-install-recommends \
        libpq5 \
        curl \
        tini \
    && rm -rf /var/lib/apt/lists/*

# 建立非 root 使用者
RUN groupadd --system app && useradd --system --gid app --home-dir ${APP_HOME} app

WORKDIR ${APP_HOME}

# 從 builder 階段複製虛擬環境
COPY --from=builder /opt/venv /opt/venv

# 複製應用程式
COPY --chown=app:app . ${APP_HOME}

USER app

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -fsS http://localhost:8000/api/v1/health || exit 1

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
