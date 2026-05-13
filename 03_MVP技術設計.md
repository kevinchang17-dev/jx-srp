# JX SRP「業務管理及客服派工系統」MVP 技術設計文件

> 版本：v1.0
> 日期：2026-05-14
> 對象：開發團隊（後端 / 前端 / DevOps）
> 適用範圍：MVP 階段

---

## 目錄

1. [技術棧最終確認](#1-技術棧最終確認)
2. [推薦套件清單](#2-推薦套件清單)
3. [專案資料夾結構](#3-專案資料夾結構)
4. [資料庫 Schema（PostgreSQL）](#4-資料庫-schemapostgresql)
5. [API 端點清單](#5-api-端點清單)
6. [即時通訊設計](#6-即時通訊設計)
7. [工單狀態機實作策略](#7-工單狀態機實作策略)
8. [SLA 計時實作策略](#8-sla-計時實作策略)
9. [LINE 整合設計](#9-line-整合設計)
10. [PWA 設計](#10-pwa-設計)
11. [安全設計](#11-安全設計)
12. [部署與環境](#12-部署與環境)
13. [CI / CD](#13-ci--cd)
14. [開發時程估算](#14-開發時程估算)

---

## 1. 技術棧最終確認

### 1.1 整體分層

| 層級 | 選用技術 | 版本 | 選用理由 | 替代方案 |
|------|---------|------|---------|---------|
| 後端框架 | FastAPI | 0.110+ | 原生 async、自動產生 OpenAPI、Pydantic v2 深度整合、效能優於 Flask/Django | Django REST Framework、Litestar |
| ASGI Server | Uvicorn (with Gunicorn workers) | 0.27+ / 21+ | FastAPI 官方推薦組合，Gunicorn 管理 worker，Uvicorn 處理 ASGI | Hypercorn、Daphne |
| 程式語言 | Python | 3.11.x | 較 3.10 提升約 25% 效能、TaskGroup、tomllib、型別 Self | Python 3.12（穩定但生態系部份套件仍在追趕） |
| 前端框架 | Vue 3 | 3.4+ | Composition API、`<script setup>` 簡潔、TS 友善、生態完整、團隊熟悉度高 | React 18、Svelte 4 |
| 前端語言 | TypeScript | 5.3+ | 大型專案維護、IDE 體驗、Vue 3 完整支援 | JavaScript（純 JS） |
| 前端建置 | Vite | 5.x | 啟動極快、HMR 順暢、Vue 官方推薦 | Webpack、Rspack |
| UI 元件庫 | Element Plus | 2.6+ | 後台管理場景齊全（Table、Form、Tree）、繁中文件完整、企業案例多 | Naive UI、Ant Design Vue |
| 資料庫 | PostgreSQL | 15.x（建議 16） | JSONB、全文檢索、視窗函式、地理資料（PostGIS 可擴充）、雲端託管成熟 | MySQL 8、SQL Server |
| 快取 / Broker | Redis | 7.2+ | Celery Broker、API Cache、Session、Pub/Sub（WebSocket scale-out） | Memcached（缺乏持久化）、RabbitMQ（僅 broker） |
| 任務佇列 | Celery | 5.3+ | 排程（beat）、重試、優先佇列、Python 生態最成熟 | RQ、Dramatiq、ARQ |
| 即時通訊 | FastAPI WebSocket + Redis Pub/Sub | 內建 | 簡單、與 FastAPI 整合無痛、可水平擴展 | Socket.IO、Centrifugo |
| 檔案儲存 | S3 / Blob Storage（雲端三家擇一） | - | 雲原生、CDN 整合、生命週期管理 | 自建 MinIO |
| ORM | SQLAlchemy 2.x | 2.0+ | 2.0 新 API 支援 async、型別友善、Alembic 整合 | Tortoise ORM、SQLModel |
| 容器化 | Docker / Docker Compose | 25+ / v2 | 跨環境一致 | Podman |
| 編排（雲端） | ECS Fargate / Azure Container Apps / Cloud Run | - | Serverless 容器、< 50 並發 CP 值高 | Kubernetes（過度設計） |
| CI / CD | GitHub Actions | - | 與 GitHub 整合、free tier 充足 | GitLab CI、CircleCI |
| 監控 | Sentry + CloudWatch / Application Insights | - | Sentry 處理錯誤追蹤，雲商工具處理基礎指標 | Datadog、Grafana Cloud |
| 日誌 | structlog + JSON 格式 → CloudWatch / Log Analytics | - | 結構化日誌易檢索 | loguru |
| API 文件 | FastAPI 內建 Swagger / ReDoc | - | 零成本，自動生成 | Stoplight |
| 程式碼品質 | Ruff、Mypy / ESLint、Prettier、Vue-tsc | 最新 | Ruff 取代 Black+Flake8+isort，超快 | Black + Flake8 + isort |
| 測試 | Pytest + httpx / Vitest + Playwright | - | 業界主流 | unittest、Jest |

### 1.2 雲端三選一比較（小型 < 50 人）

| 服務面向 | AWS | Azure | GCP |
|---------|-----|-------|-----|
| 容器 | ECS Fargate | Container Apps | Cloud Run |
| DB | RDS PostgreSQL | Azure Database for PostgreSQL | Cloud SQL |
| Redis | ElastiCache | Azure Cache for Redis | Memorystore |
| 物件儲存 | S3 | Blob Storage | Cloud Storage |
| Secrets | Secrets Manager | Key Vault | Secret Manager |
| Email | SES | Communication Services | 第三方（SendGrid） |

> **建議**：若團隊無偏好，**AWS** 文件最豐富、社群最大；若公司已使用 Microsoft 365，**Azure** 整合度最佳。

---

## 2. 推薦套件清單

### 2.1 後端套件（pyproject.toml 概覽）

| 套件 | 版本 | 用途 |
|------|-----|------|
| `fastapi` | ^0.110 | Web 框架 |
| `uvicorn[standard]` | ^0.27 | ASGI Server |
| `gunicorn` | ^21.0 | Process manager（Production） |
| `sqlalchemy[asyncio]` | ^2.0 | ORM（async） |
| `asyncpg` | ^0.29 | PostgreSQL async driver |
| `psycopg[binary]` | ^3.1 | 同步 driver（Alembic 用） |
| `alembic` | ^1.13 | DB schema migration |
| `pydantic` | ^2.6 | 資料驗證 / Schema |
| `pydantic-settings` | ^2.2 | `.env` 設定管理 |
| `python-jose[cryptography]` | ^3.3 | JWT 簽發 / 驗證 |
| `passlib[argon2]` | ^1.7 | 密碼雜湊（Argon2id） |
| `python-multipart` | ^0.0.9 | 表單 / 檔案上傳解析 |
| `celery[redis]` | ^5.3 | 非同步任務 + 排程 |
| `redis` | ^5.0 | Redis client（async 支援） |
| `httpx` | ^0.27 | 非同步 HTTP client（呼叫 LINE API） |
| `line-bot-sdk` | ^3.10 | LINE Messaging API |
| `boto3` | ^1.34 | AWS SDK（S3、SES） |
| `azure-storage-blob` | ^12.19 | （若選 Azure） |
| `google-cloud-storage` | ^2.14 | （若選 GCP） |
| `structlog` | ^24.1 | 結構化日誌 |
| `sentry-sdk[fastapi]` | ^1.40 | 錯誤追蹤 |
| `slowapi` | ^0.1.9 | API 速率限制 |
| `pyjwt` | ^2.8 | （備用） |
| `cryptography` | ^42.0 | AES 加密敏感欄位 |
| `transitions` | ^0.9 | 工單狀態機 |
| `apscheduler` | ^3.10 | （備用排程） |
| `tenacity` | ^8.2 | 重試裝飾器（呼叫外部 API） |
| `python-dateutil` | ^2.9 | 時區 / RRULE |
| `pytz` / `zoneinfo` | 內建 | 時區處理（Asia/Taipei） |
| `email-validator` | ^2.1 | Pydantic EmailStr |
| `pytest` / `pytest-asyncio` / `pytest-cov` | latest | 測試 |
| `ruff` / `mypy` | latest | 程式碼品質 |
| `factory-boy` / `faker` | latest | 測試資料 |

### 2.2 前端套件（package.json 概覽）

| 套件 | 用途 |
|------|------|
| `vue` ^3.4 | 核心框架 |
| `vue-router` ^4.3 | 路由 |
| `pinia` ^2.1 | 狀態管理 |
| `pinia-plugin-persistedstate` | 狀態持久化（localStorage） |
| `typescript` ^5.3 | 型別系統 |
| `vite` ^5.x | 建置工具 |
| `@vitejs/plugin-vue` | Vue SFC 支援 |
| `vite-plugin-pwa` | PWA / Service Worker |
| `element-plus` ^2.6 | UI 元件庫 |
| `@element-plus/icons-vue` | Icon |
| `axios` ^1.6 | HTTP client（攔截器處理 token） |
| `@vueuse/core` ^10 | Composition utilities（useStorage、useWebSocket） |
| `dayjs` ^1.11 | 時間處理（替代 moment，輕量） |
| `echarts` ^5.5 + `vue-echarts` | 報表圖表 |
| `xlsx` / `exceljs` | 匯出 Excel |
| `vee-validate` + `yup` | 表單驗證（補強 Element Plus） |
| `lodash-es` | 工具函式（tree-shakable） |
| `nprogress` | 路由進度條 |
| `@vueuse/integrations` | useQRCode 等 |
| `pinia-plugin-persistedstate` | 持久化 store |
| `vue-i18n` ^9 | 國際化（為未來保留） |
| `vue-tsc` | 型別檢查 |
| `eslint` / `@vue/eslint-config-typescript` / `prettier` | 品質 |
| `vitest` / `@vue/test-utils` / `playwright` | 測試 |
| `liff` | LINE LIFF SDK（外勤 PWA 與 LINE 整合） |
| `workbox-window` | Service Worker 控制（由 vite-plugin-pwa 帶入） |

---

## 3. 專案資料夾結構

### 3.1 後端（jx-srp-backend）

```
jx-srp-backend/
├── app/
│   ├── __init__.py
│   ├── main.py                    # FastAPI 入口（建立 app、註冊 router、middleware）
│   ├── core/                      # 核心設定與基礎建設
│   │   ├── config.py              # Pydantic Settings（讀取 .env）
│   │   ├── security.py            # JWT、密碼雜湊、加解密
│   │   ├── database.py            # SQLAlchemy engine / session
│   │   ├── redis_client.py        # Redis 連線
│   │   ├── celery_app.py          # Celery 實例與 beat schedule
│   │   ├── logging.py             # structlog 設定
│   │   ├── exceptions.py          # 自訂例外類別
│   │   └── dependencies.py        # 共用 FastAPI Depends（get_db、get_current_user）
│   │
│   ├── api/                       # API 路由層（只負責 HTTP）
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── router.py          # 聚合所有 endpoint
│   │       ├── endpoints/
│   │       │   ├── auth.py
│   │       │   ├── users.py
│   │       │   ├── customers.py
│   │       │   ├── orders.py
│   │       │   ├── work_orders.py
│   │       │   ├── dispatches.py
│   │       │   ├── technicians.py
│   │       │   ├── sla.py
│   │       │   ├── notifications.py
│   │       │   ├── reports.py
│   │       │   ├── line_webhook.py
│   │       │   ├── files.py
│   │       │   ├── settings.py
│   │       │   └── ws.py          # WebSocket endpoint
│   │       └── deps.py            # 該版本專屬依賴
│   │
│   ├── models/                    # SQLAlchemy ORM 模型（與資料表對應）
│   │   ├── base.py                # Base、TimestampMixin、SoftDeleteMixin
│   │   ├── user.py
│   │   ├── customer.py
│   │   ├── order.py
│   │   ├── work_order.py
│   │   ├── dispatch.py
│   │   ├── technician.py
│   │   ├── sla.py
│   │   ├── notification.py
│   │   ├── audit.py
│   │   ├── line.py
│   │   └── system.py
│   │
│   ├── schemas/                   # Pydantic Schema（Request / Response）
│   │   ├── common.py              # 分頁、ID 等通用
│   │   ├── user.py
│   │   ├── customer.py
│   │   └── ...                    # 對應 models
│   │
│   ├── services/                  # 商業邏輯層
│   │   ├── auth_service.py
│   │   ├── user_service.py
│   │   ├── work_order_service.py
│   │   ├── dispatch_service.py
│   │   ├── sla_service.py
│   │   ├── notification_service.py
│   │   ├── line_service.py
│   │   ├── file_service.py
│   │   └── report_service.py
│   │
│   ├── repositories/              # 資料存取層（封裝複雜查詢）
│   │   ├── base.py
│   │   ├── work_order_repo.py
│   │   └── ...
│   │
│   ├── state_machines/            # 狀態機
│   │   └── work_order_fsm.py
│   │
│   ├── tasks/                     # Celery 任務
│   │   ├── __init__.py
│   │   ├── sla_tasks.py           # SLA 計時掃描
│   │   ├── notification_tasks.py  # 推送通知（Email、LINE）
│   │   ├── report_tasks.py        # 報表預計算
│   │   └── cleanup_tasks.py
│   │
│   ├── integrations/              # 外部整合
│   │   ├── line/
│   │   │   ├── client.py
│   │   │   ├── webhook_handler.py
│   │   │   └── messages.py        # 訊息模板
│   │   ├── storage/
│   │   │   ├── base.py            # StorageBackend 介面
│   │   │   ├── s3.py
│   │   │   ├── azure_blob.py
│   │   │   └── gcs.py
│   │   └── email/
│   │       └── ses.py
│   │
│   ├── ws/                        # WebSocket 管理
│   │   ├── manager.py             # ConnectionManager（含 Redis Pub/Sub）
│   │   └── events.py              # 事件類型定義
│   │
│   └── utils/
│       ├── datetime.py
│       ├── sequence.py            # 編號產生器（工單號、訂單號）
│       └── pagination.py
│
├── alembic/                       # 資料庫 migration
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
│
├── tests/
│   ├── conftest.py
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── scripts/
│   ├── seed_data.py               # 初始資料
│   └── create_admin.py
│
├── .env.example
├── alembic.ini
├── pyproject.toml
├── ruff.toml
├── mypy.ini
├── Dockerfile
├── docker-compose.yml
├── docker-compose.dev.yml
└── README.md
```

### 3.2 前端（jx-srp-frontend）

```
jx-srp-frontend/
├── public/
│   ├── favicon.ico
│   ├── manifest.webmanifest        # PWA manifest
│   └── icons/                      # PWA 圖示（多尺寸）
│
├── src/
│   ├── main.ts                     # 應用程式入口
│   ├── App.vue
│   │
│   ├── api/                        # API client（呼叫後端）
│   │   ├── http.ts                 # Axios 實例、攔截器
│   │   ├── auth.ts
│   │   ├── customers.ts
│   │   ├── work-orders.ts
│   │   └── ...
│   │
│   ├── router/
│   │   ├── index.ts
│   │   ├── guards.ts               # 路由守衛（驗證、權限）
│   │   └── routes/
│   │       ├── back-office.ts      # 後台路由
│   │       └── field.ts            # 外勤 PWA 路由
│   │
│   ├── stores/                     # Pinia
│   │   ├── auth.ts
│   │   ├── user.ts
│   │   ├── notifications.ts
│   │   └── app.ts
│   │
│   ├── views/                      # 頁面
│   │   ├── auth/
│   │   │   ├── LoginView.vue
│   │   │   └── ForgotPasswordView.vue
│   │   ├── dashboard/
│   │   ├── customers/
│   │   ├── orders/
│   │   ├── work-orders/
│   │   ├── dispatches/
│   │   ├── technicians/
│   │   ├── sla/
│   │   ├── reports/
│   │   ├── settings/
│   │   └── field/                  # 外勤 PWA 專用頁面
│   │       ├── FieldHomeView.vue
│   │       ├── MyTasksView.vue
│   │       └── TaskDetailView.vue
│   │
│   ├── components/                 # 共用元件
│   │   ├── common/                 # 通用（按鈕、空狀態）
│   │   ├── layout/                 # AppLayout、Sidebar、Header
│   │   ├── work-order/             # 工單相關元件
│   │   └── notifications/          # 通知中心
│   │
│   ├── composables/                # 自訂 Composition Functions
│   │   ├── useAuth.ts
│   │   ├── usePermission.ts
│   │   ├── useWebSocket.ts
│   │   ├── usePagination.ts
│   │   └── useUpload.ts
│   │
│   ├── directives/                 # 自訂指令
│   │   └── permission.ts           # v-perm="'wo.create'"
│   │
│   ├── utils/
│   │   ├── datetime.ts             # dayjs 包裝（時區）
│   │   ├── format.ts
│   │   ├── validators.ts
│   │   └── storage.ts
│   │
│   ├── types/                      # TypeScript 型別
│   │   ├── api.ts                  # API DTO
│   │   ├── work-order.ts
│   │   └── enums.ts
│   │
│   ├── locales/                    # i18n（中文為主，預留）
│   │   └── zh-TW.json
│   │
│   ├── styles/
│   │   ├── index.scss
│   │   ├── variables.scss
│   │   └── element-overrides.scss
│   │
│   └── pwa/
│       ├── register-sw.ts
│       └── push-notifications.ts
│
├── tests/
│   ├── unit/
│   └── e2e/
│
├── .env.example
├── index.html
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── package.json
├── eslint.config.js
├── Dockerfile
└── README.md
```

---

## 4. 資料庫 Schema（PostgreSQL）

> **共同規則**：
> - 主鍵採用 `BIGSERIAL`（簡單可讀）；對外洩漏需謹慎的場景用 `UUID`。
> - 所有時間欄位使用 `TIMESTAMP WITH TIME ZONE`（PostgreSQL 內部以 UTC 儲存）。
> - 共用欄位：`created_at`、`updated_at`、`created_by`、`updated_by`、`is_deleted`（軟刪除）。
> - 命名：snake_case，表名複數，外鍵欄位 `xxx_id`。
> - 啟用擴充：`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`（加密用）、`"pg_trgm"`（模糊搜尋）。

### 4.1 通用列舉（用 CHECK 或 system_dicts）

> 為彈性考量，狀態類採 `VARCHAR + CHECK`；不易變動者可改 `ENUM`。

### 4.2 IAM 模組

```sql
-- 部門
CREATE TABLE departments (
    id            BIGSERIAL PRIMARY KEY,
    code          VARCHAR(50)  NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    parent_id     BIGINT       NULL REFERENCES departments(id),
    sort_order    INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_departments_parent ON departments(parent_id);
COMMENT ON TABLE departments IS '部門組織';

-- 角色
CREATE TABLE roles (
    id            BIGSERIAL PRIMARY KEY,
    code          VARCHAR(50)  NOT NULL UNIQUE,        -- ex: admin, sales, dispatcher, tech
    name          VARCHAR(100) NOT NULL,
    description   TEXT,
    permissions   JSONB        NOT NULL DEFAULT '[]'::jsonb,  -- 權限碼陣列
    is_system     BOOLEAN      NOT NULL DEFAULT FALSE, -- 系統內建不可刪
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
COMMENT ON COLUMN roles.permissions IS '權限碼陣列，例：["wo.create","wo.assign"]';

-- 使用者
CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,                 -- Argon2id
    display_name    VARCHAR(100) NOT NULL,
    phone           VARCHAR(20),
    avatar_url      VARCHAR(500),
    department_id   BIGINT       REFERENCES departments(id),
    status          VARCHAR(20)  NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','disabled','locked')),
    last_login_at   TIMESTAMPTZ,
    last_login_ip   VARCHAR(45),
    failed_attempts INT          NOT NULL DEFAULT 0,
    locked_until    TIMESTAMPTZ,
    is_deleted      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by      BIGINT,
    updated_by      BIGINT
);
CREATE INDEX idx_users_dept     ON users(department_id);
CREATE INDEX idx_users_status   ON users(status);
CREATE INDEX idx_users_email    ON users(email);

-- 使用者與角色（多對多）
CREATE TABLE user_roles (
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id    BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by BIGINT,
    PRIMARY KEY (user_id, role_id)
);
```

### 4.3 CRM 模組

```sql
-- 客戶
CREATE TABLE customers (
    id              BIGSERIAL PRIMARY KEY,
    code            VARCHAR(50)  NOT NULL UNIQUE,        -- 客戶編號，自動產生
    name            VARCHAR(200) NOT NULL,
    type            VARCHAR(20)  NOT NULL DEFAULT 'company'
                    CHECK (type IN ('company','individual')),
    tax_id          VARCHAR(20),                          -- 統編
    industry        VARCHAR(50),
    level           VARCHAR(10)  NOT NULL DEFAULT 'C'
                    CHECK (level IN ('A','B','C','D')),
    source          VARCHAR(50),                          -- 來源
    owner_user_id   BIGINT REFERENCES users(id),          -- 業務負責人
    address         VARCHAR(500),
    city            VARCHAR(50),
    district        VARCHAR(50),
    postal_code     VARCHAR(10),
    phone           VARCHAR(50),
    email           VARCHAR(255),
    website         VARCHAR(255),
    note            TEXT,
    extra           JSONB        NOT NULL DEFAULT '{}'::jsonb,
    is_deleted      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by      BIGINT,
    updated_by      BIGINT
);
CREATE INDEX idx_customers_owner    ON customers(owner_user_id);
CREATE INDEX idx_customers_name_trgm ON customers USING gin (name gin_trgm_ops);
CREATE INDEX idx_customers_tax      ON customers(tax_id);

-- 聯絡人
CREATE TABLE contacts (
    id              BIGSERIAL PRIMARY KEY,
    customer_id     BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    title           VARCHAR(100),
    phone           VARCHAR(50),
    mobile          VARCHAR(50),
    email           VARCHAR(255),
    line_user_id    VARCHAR(100),                      -- LINE 使用者 ID（綁定）
    is_primary      BOOLEAN NOT NULL DEFAULT FALSE,
    note            TEXT,
    is_deleted      BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_contacts_customer  ON contacts(customer_id);
CREATE INDEX idx_contacts_line      ON contacts(line_user_id);
CREATE UNIQUE INDEX uq_contacts_primary
    ON contacts(customer_id) WHERE is_primary = TRUE AND is_deleted = FALSE;
```

### 4.4 業務（訂單）模組

```sql
-- 產品
CREATE TABLE products (
    id          BIGSERIAL PRIMARY KEY,
    code        VARCHAR(50)  NOT NULL UNIQUE,
    name        VARCHAR(200) NOT NULL,
    category    VARCHAR(50),
    unit        VARCHAR(20)  NOT NULL DEFAULT '個',
    unit_price  NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_rate    NUMERIC(5,4)  NOT NULL DEFAULT 0.05,
    description TEXT,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_products_category ON products(category);

-- 訂單
CREATE TABLE orders (
    id              BIGSERIAL PRIMARY KEY,
    order_no        VARCHAR(30)  NOT NULL UNIQUE,
    customer_id     BIGINT       NOT NULL REFERENCES customers(id),
    sales_user_id   BIGINT       REFERENCES users(id),
    status          VARCHAR(20)  NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','confirmed','processing','completed','cancelled')),
    order_date      DATE         NOT NULL DEFAULT CURRENT_DATE,
    expected_date   DATE,
    subtotal        NUMERIC(14,2) NOT NULL DEFAULT 0,
    tax             NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_amount    NUMERIC(14,2) NOT NULL DEFAULT 0,
    note            TEXT,
    is_deleted      BOOLEAN      NOT NULL DEFAULT FALSE,
    version         INT          NOT NULL DEFAULT 1,     -- 樂觀鎖
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_by      BIGINT,
    updated_by      BIGINT
);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_status   ON orders(status);
CREATE INDEX idx_orders_date     ON orders(order_date DESC);

-- 訂單明細
CREATE TABLE order_items (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id  BIGINT REFERENCES products(id),
    name        VARCHAR(200) NOT NULL,    -- 快照
    quantity    NUMERIC(12,3) NOT NULL DEFAULT 1,
    unit        VARCHAR(20)  NOT NULL,
    unit_price  NUMERIC(12,2) NOT NULL,
    discount    NUMERIC(5,4) NOT NULL DEFAULT 0,
    subtotal    NUMERIC(14,2) NOT NULL,
    note        TEXT,
    sort_order  INT NOT NULL DEFAULT 0
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
```

### 4.5 工單模組

```sql
-- 工單分類
CREATE TABLE work_order_categories (
    id            BIGSERIAL PRIMARY KEY,
    code          VARCHAR(50)  NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    sla_policy_id BIGINT,                              -- 預設套用的 SLA
    color         VARCHAR(10),                          -- UI 顯示色
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order    INT     NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 工單
CREATE TABLE work_orders (
    id                  BIGSERIAL PRIMARY KEY,
    work_order_no       VARCHAR(30)  NOT NULL UNIQUE,
    category_id         BIGINT REFERENCES work_order_categories(id),
    customer_id         BIGINT NOT NULL REFERENCES customers(id),
    contact_id          BIGINT REFERENCES contacts(id),
    order_id            BIGINT REFERENCES orders(id),
    title               VARCHAR(255) NOT NULL,
    description         TEXT,
    priority            VARCHAR(10)  NOT NULL DEFAULT 'normal'
                        CHECK (priority IN ('low','normal','high','urgent')),
    status              VARCHAR(20)  NOT NULL DEFAULT 'new'
                        CHECK (status IN
                          ('new','assigned','accepted','in_progress',
                           'on_hold','completed','closed','cancelled')),
    source              VARCHAR(20)  NOT NULL DEFAULT 'manual'
                        CHECK (source IN ('manual','line','phone','email','web')),
    service_area_id     BIGINT,
    address             VARCHAR(500),
    location_lat        NUMERIC(10,7),
    location_lng        NUMERIC(10,7),
    requested_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    scheduled_start_at  TIMESTAMPTZ,
    scheduled_end_at    TIMESTAMPTZ,
    actual_start_at     TIMESTAMPTZ,
    actual_end_at       TIMESTAMPTZ,
    sla_policy_id       BIGINT,
    sla_deadline_at     TIMESTAMPTZ,
    assigned_to         BIGINT REFERENCES users(id),    -- 主要負責技術員
    created_by          BIGINT REFERENCES users(id),
    closed_at           TIMESTAMPTZ,
    close_reason        VARCHAR(255),
    customer_signature  VARCHAR(500),                    -- 簽名圖檔 URL
    rating              INT CHECK (rating BETWEEN 1 AND 5),
    rating_comment      TEXT,
    extra               JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_deleted          BOOLEAN NOT NULL DEFAULT FALSE,
    version             INT NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by          BIGINT
);
CREATE INDEX idx_wo_customer        ON work_orders(customer_id);
CREATE INDEX idx_wo_status          ON work_orders(status);
CREATE INDEX idx_wo_assigned        ON work_orders(assigned_to);
CREATE INDEX idx_wo_sla_deadline    ON work_orders(sla_deadline_at)
    WHERE status NOT IN ('completed','closed','cancelled');
CREATE INDEX idx_wo_scheduled_start ON work_orders(scheduled_start_at);
CREATE INDEX idx_wo_priority_status ON work_orders(priority, status);

-- 工單事件 / 異動紀錄
CREATE TABLE work_order_logs (
    id            BIGSERIAL PRIMARY KEY,
    work_order_id BIGINT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    event_type    VARCHAR(50) NOT NULL,   -- created/assigned/status_changed/comment/check_in/check_out
    from_value    VARCHAR(100),
    to_value      VARCHAR(100),
    content       TEXT,
    metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    operator_id   BIGINT REFERENCES users(id),
    operator_type VARCHAR(20) NOT NULL DEFAULT 'user'
                  CHECK (operator_type IN ('user','system','line','customer'))
);
CREATE INDEX idx_wo_logs_wo   ON work_order_logs(work_order_id);
CREATE INDEX idx_wo_logs_type ON work_order_logs(event_type);
CREATE INDEX idx_wo_logs_time ON work_order_logs(occurred_at DESC);

-- 附件（工單、客戶、訂單共用）
CREATE TABLE attachments (
    id            BIGSERIAL PRIMARY KEY,
    owner_type    VARCHAR(30) NOT NULL,   -- work_order/customer/order
    owner_id      BIGINT NOT NULL,
    filename      VARCHAR(255) NOT NULL,
    storage_key   VARCHAR(500) NOT NULL,  -- S3/Blob key
    content_type  VARCHAR(100),
    size_bytes    BIGINT,
    category      VARCHAR(50),            -- photo_before/photo_after/signature/file
    uploaded_by   BIGINT REFERENCES users(id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_att_owner ON attachments(owner_type, owner_id);
```

### 4.6 派工 / 技術員模組

```sql
-- 技能字典
CREATE TABLE skills (
    id          BIGSERIAL PRIMARY KEY,
    code        VARCHAR(50)  NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

-- 服務區
CREATE TABLE service_areas (
    id        BIGSERIAL PRIMARY KEY,
    code      VARCHAR(50)  NOT NULL UNIQUE,
    name      VARCHAR(100) NOT NULL,
    city      VARCHAR(50),
    districts JSONB NOT NULL DEFAULT '[]'::jsonb,   -- ["中正區","大安區"]
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 技術員
CREATE TABLE technicians (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    employee_no     VARCHAR(30) UNIQUE,
    service_area_id BIGINT REFERENCES service_areas(id),
    status          VARCHAR(20) NOT NULL DEFAULT 'available'
                    CHECK (status IN ('available','busy','off_duty','leave')),
    max_daily_jobs  INT NOT NULL DEFAULT 5,
    current_lat     NUMERIC(10,7),
    current_lng     NUMERIC(10,7),
    location_at     TIMESTAMPTZ,
    note            TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_tech_status ON technicians(status);
CREATE INDEX idx_tech_area   ON technicians(service_area_id);

-- 技術員技能（多對多）
CREATE TABLE technician_skills (
    technician_id BIGINT NOT NULL REFERENCES technicians(id) ON DELETE CASCADE,
    skill_id      BIGINT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    level         INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 5),
    PRIMARY KEY (technician_id, skill_id)
);

-- 派工紀錄（一張工單可能多次派工 / 改派）
CREATE TABLE dispatches (
    id              BIGSERIAL PRIMARY KEY,
    work_order_id   BIGINT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    technician_id   BIGINT NOT NULL REFERENCES technicians(id),
    dispatched_by   BIGINT REFERENCES users(id),
    dispatched_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    accepted_at     TIMESTAMPTZ,
    declined_at     TIMESTAMPTZ,
    decline_reason  VARCHAR(255),
    arrived_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (status IN
                      ('pending','accepted','declined','arrived','completed','cancelled')),
    note            TEXT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,   -- 最新一筆為 TRUE
    version         INT NOT NULL DEFAULT 1
);
CREATE INDEX idx_dispatch_wo        ON dispatches(work_order_id);
CREATE INDEX idx_dispatch_tech      ON dispatches(technician_id);
CREATE INDEX idx_dispatch_status    ON dispatches(status);
CREATE UNIQUE INDEX uq_dispatch_active_wo
    ON dispatches(work_order_id) WHERE is_active = TRUE;
```

### 4.7 SLA 模組

```sql
-- SLA 政策
CREATE TABLE sla_policies (
    id                BIGSERIAL PRIMARY KEY,
    code              VARCHAR(50)  NOT NULL UNIQUE,
    name              VARCHAR(100) NOT NULL,
    description       TEXT,
    -- 觸發條件（可選 priority、category、customer level）
    match_priority    VARCHAR(10),
    match_category_id BIGINT REFERENCES work_order_categories(id),
    match_customer_level VARCHAR(10),
    -- 計時規則
    respond_minutes   INT NOT NULL DEFAULT 60,    -- 受理回應期限
    arrive_minutes    INT NOT NULL DEFAULT 240,   -- 到場期限
    resolve_minutes   INT NOT NULL DEFAULT 1440,  -- 結案期限
    business_hours_only BOOLEAN NOT NULL DEFAULT TRUE,
    business_hours    JSONB NOT NULL DEFAULT
        '{"mon":["09:00","18:00"],"tue":["09:00","18:00"],
          "wed":["09:00","18:00"],"thu":["09:00","18:00"],
          "fri":["09:00","18:00"]}'::jsonb,
    pause_on_status   JSONB NOT NULL DEFAULT '["on_hold"]'::jsonb,
    priority          INT NOT NULL DEFAULT 100,   -- 多政策匹配時的優先序
    is_active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- SLA 實例（每張工單套用一筆）
CREATE TABLE sla_instances (
    id                BIGSERIAL PRIMARY KEY,
    work_order_id     BIGINT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    policy_id         BIGINT NOT NULL REFERENCES sla_policies(id),
    started_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    respond_due_at    TIMESTAMPTZ,
    respond_done_at   TIMESTAMPTZ,
    arrive_due_at     TIMESTAMPTZ,
    arrive_done_at    TIMESTAMPTZ,
    resolve_due_at    TIMESTAMPTZ,
    resolve_done_at   TIMESTAMPTZ,
    paused_at         TIMESTAMPTZ,
    paused_seconds    BIGINT NOT NULL DEFAULT 0,  -- 累計暫停秒數
    status            VARCHAR(20) NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active','paused','met','breached','cancelled')),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sla_wo       ON sla_instances(work_order_id);
CREATE INDEX idx_sla_due      ON sla_instances(resolve_due_at)
    WHERE status = 'active';

-- SLA 違反紀錄
CREATE TABLE sla_breaches (
    id              BIGSERIAL PRIMARY KEY,
    sla_instance_id BIGINT NOT NULL REFERENCES sla_instances(id) ON DELETE CASCADE,
    work_order_id   BIGINT NOT NULL REFERENCES work_orders(id),
    stage           VARCHAR(20) NOT NULL CHECK (stage IN ('respond','arrive','resolve')),
    breached_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    over_seconds    BIGINT NOT NULL,
    notified        BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX idx_breach_wo ON sla_breaches(work_order_id);
```

### 4.8 通知 / 稽核 / LINE / 系統

```sql
-- 通知
CREATE TABLE notifications (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type         VARCHAR(50) NOT NULL,            -- work_order.assigned 等
    title        VARCHAR(255) NOT NULL,
    content      TEXT,
    link         VARCHAR(500),
    payload      JSONB NOT NULL DEFAULT '{}'::jsonb,
    channel      VARCHAR(20) NOT NULL DEFAULT 'in_app'
                 CHECK (channel IN ('in_app','email','line','push','sms')),
    is_read      BOOLEAN NOT NULL DEFAULT FALSE,
    read_at      TIMESTAMPTZ,
    sent_at      TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notif_user_unread ON notifications(user_id) WHERE is_read = FALSE;
CREATE INDEX idx_notif_type        ON notifications(type);

-- 稽核日誌
CREATE TABLE audit_logs (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT REFERENCES users(id),
    action       VARCHAR(100) NOT NULL,           -- user.login / wo.update
    resource     VARCHAR(50)  NOT NULL,           -- work_order
    resource_id  VARCHAR(50),
    method       VARCHAR(10),
    path         VARCHAR(500),
    ip           VARCHAR(45),
    user_agent   VARCHAR(500),
    before_data  JSONB,
    after_data   JSONB,
    status_code  INT,
    duration_ms  INT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_res  ON audit_logs(resource, resource_id);
CREATE INDEX idx_audit_time ON audit_logs(created_at DESC);

-- LINE 使用者綁定
CREATE TABLE line_users (
    id              BIGSERIAL PRIMARY KEY,
    line_user_id    VARCHAR(100) NOT NULL UNIQUE,
    display_name    VARCHAR(100),
    picture_url     VARCHAR(500),
    -- 綁定對象（聯絡人或內部使用者）
    contact_id      BIGINT REFERENCES contacts(id),
    user_id         BIGINT REFERENCES users(id),
    status          VARCHAR(20) NOT NULL DEFAULT 'unbound'
                    CHECK (status IN ('unbound','pending','bound','blocked')),
    bound_at        TIMESTAMPTZ,
    last_active_at  TIMESTAMPTZ,
    extra           JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_line_users_contact ON line_users(contact_id);
CREATE INDEX idx_line_users_user    ON line_users(user_id);

-- LINE 訊息記錄
CREATE TABLE line_messages (
    id              BIGSERIAL PRIMARY KEY,
    line_user_id    VARCHAR(100) NOT NULL,
    direction       VARCHAR(10)  NOT NULL CHECK (direction IN ('inbound','outbound')),
    message_type    VARCHAR(30)  NOT NULL,        -- text/image/sticker/flex
    content         TEXT,
    raw_payload     JSONB,
    work_order_id   BIGINT REFERENCES work_orders(id),
    processed       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_line_msg_user ON line_messages(line_user_id);
CREATE INDEX idx_line_msg_wo   ON line_messages(work_order_id);

-- 系統字典
CREATE TABLE system_dicts (
    id          BIGSERIAL PRIMARY KEY,
    category    VARCHAR(50)  NOT NULL,        -- ex: industry, customer_source
    code        VARCHAR(50)  NOT NULL,
    label       VARCHAR(100) NOT NULL,
    sort_order  INT NOT NULL DEFAULT 0,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    extra       JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (category, code)
);
CREATE INDEX idx_dict_cat ON system_dicts(category);

-- 編號產生器（防併發）
CREATE TABLE sequence_numbers (
    key         VARCHAR(50) PRIMARY KEY,        -- ex: WO-202605, ORDER-202605
    current_val BIGINT NOT NULL DEFAULT 0,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE sequence_numbers IS '透過 SELECT FOR UPDATE 取號';
```

### 4.9 觸發器（updated_at 自動維護）

```sql
CREATE OR REPLACE FUNCTION trg_set_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END $$ LANGUAGE plpgsql;

-- 對需要的表逐一掛載，例：
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();
-- （customers, orders, work_orders, dispatches, sla_instances ... 同理）
```

---

## 5. API 端點清單

> 統一前綴：`/api/v1`
> 認證方式：HTTP Header `Authorization: Bearer <JWT>`
> 標準回應：`{ "code": 0, "message": "ok", "data": ... }`
> 錯誤回應：HTTP 4xx/5xx + `{ "code": <非0>, "message": "...", "errors": [...] }`
> 分頁參數：`?page=1&page_size=20&sort=-created_at`

### 5.1 認證（auth）

| 方法 | 路徑 | 用途 | 請求 | 回應 | 權限 | 即時 |
|------|------|------|------|------|------|------|
| POST | /auth/login | 登入 | `{username,password}` | `{access_token,refresh_token,user}` | 公開 | - |
| POST | /auth/refresh | 換 token | `{refresh_token}` | `{access_token}` | 公開 | - |
| POST | /auth/logout | 登出（撤銷 refresh） | - | - | 已登入 | - |
| GET  | /auth/me | 取得自己 | - | `User + permissions` | 已登入 | - |
| POST | /auth/change-password | 改密碼 | `{old,new}` | - | 已登入 | - |
| POST | /auth/forgot-password | 忘記密碼 | `{email}` | - | 公開 | - |
| POST | /auth/reset-password | 重設 | `{token,new}` | - | 公開 | - |

### 5.2 使用者 / 角色 / 部門

| 方法 | 路徑 | 用途 | 權限 |
|------|------|------|------|
| GET  | /users | 列表（分頁、搜尋、過濾 status/dept） | user.read |
| POST | /users | 建立 | user.create |
| GET  | /users/{id} | 詳情 | user.read |
| PUT  | /users/{id} | 編輯 | user.update |
| DELETE | /users/{id} | 停用 / 軟刪 | user.delete |
| POST | /users/{id}/reset-password | 重設密碼 | user.update |
| POST | /users/{id}/roles | 指派角色 `{role_ids[]}` | user.update |
| GET  | /roles | 角色列表 | role.read |
| POST | /roles | 建立 | role.create |
| PUT  | /roles/{id} | 編輯 | role.update |
| DELETE | /roles/{id} | 刪除 | role.delete |
| GET  | /departments | 部門樹 | dept.read |
| POST | /departments | 建立 | dept.create |
| PUT  | /departments/{id} | 編輯 | dept.update |
| DELETE | /departments/{id} | 刪除 | dept.delete |

### 5.3 客戶 / 聯絡人

| 方法 | 路徑 | 用途 | 權限 |
|------|------|------|------|
| GET  | /customers | 列表（搜尋 name/tax_id/level，過濾 owner） | customer.read |
| POST | /customers | 建立 | customer.create |
| GET  | /customers/{id} | 詳情（含聯絡人摘要） | customer.read |
| PUT  | /customers/{id} | 編輯 | customer.update |
| DELETE | /customers/{id} | 軟刪 | customer.delete |
| GET  | /customers/{id}/contacts | 聯絡人列表 | customer.read |
| POST | /customers/{id}/contacts | 新增聯絡人 | customer.update |
| PUT  | /contacts/{id} | 編輯聯絡人 | customer.update |
| DELETE | /contacts/{id} | 刪除 | customer.update |
| GET  | /customers/{id}/work-orders | 客戶的工單 | wo.read |
| GET  | /customers/{id}/orders | 客戶的訂單 | order.read |

### 5.4 訂單

| 方法 | 路徑 | 用途 | 權限 |
|------|------|------|------|
| GET  | /orders | 列表 | order.read |
| POST | /orders | 建立（含 items） | order.create |
| GET  | /orders/{id} | 詳情 | order.read |
| PUT  | /orders/{id} | 編輯（draft 才可） | order.update |
| DELETE | /orders/{id} | 取消 / 軟刪 | order.delete |
| POST | /orders/{id}/confirm | 確認單 | order.update |
| POST | /orders/{id}/cancel | 取消 | order.update |
| GET  | /products | 產品列表 | product.read |
| POST | /products | 建立 | product.manage |
| PUT  | /products/{id} | 編輯 | product.manage |

### 5.5 工單（核心）

| 方法 | 路徑 | 用途 | 權限 | 即時 |
|------|------|------|------|------|
| GET  | /work-orders | 列表（多條件） | wo.read | - |
| POST | /work-orders | 建立 | wo.create | 推 `wo.created` |
| GET  | /work-orders/{id} | 詳情（含 logs、attachments、dispatch、sla） | wo.read | - |
| PUT  | /work-orders/{id} | 編輯（依狀態檢查） | wo.update | 推 `wo.updated` |
| DELETE | /work-orders/{id} | 取消 / 軟刪 | wo.delete | 推 `wo.cancelled` |
| POST | /work-orders/{id}/transition | 狀態轉換 `{event,note}` | wo.update | 推 `wo.status_changed` |
| POST | /work-orders/{id}/assign | 指派 `{technician_id}` | wo.assign | 推 `wo.assigned` |
| POST | /work-orders/{id}/accept | 技術員接單 | wo.field | 推 `wo.accepted` |
| POST | /work-orders/{id}/decline | 拒單 `{reason}` | wo.field | 推 `wo.declined` |
| POST | /work-orders/{id}/check-in | 到場（含 GPS） | wo.field | 推 `wo.arrived` |
| POST | /work-orders/{id}/check-out | 完工 `{note,attachments,signature}` | wo.field | 推 `wo.completed` |
| POST | /work-orders/{id}/hold | 暫停 `{reason}` | wo.update | 推 `wo.on_hold` |
| POST | /work-orders/{id}/resume | 恢復 | wo.update | 推 `wo.resumed` |
| POST | /work-orders/{id}/close | 結案 | wo.close | 推 `wo.closed` |
| POST | /work-orders/{id}/reopen | 重啟 | wo.close | - |
| POST | /work-orders/{id}/comments | 留言 | wo.read | - |
| GET  | /work-orders/{id}/logs | 異動歷程 | wo.read | - |
| POST | /work-orders/{id}/attachments | 上傳附件 | wo.update | - |
| GET  | /work-orders/{id}/dispatches | 派工歷程 | wo.read | - |
| POST | /work-orders/{id}/rating | 客戶評分 | 公開 + token | - |
| GET  | /work-orders/categories | 類別列表 | wo.read | - |

### 5.6 派工 / 技術員

| 方法 | 路徑 | 用途 | 權限 |
|------|------|------|------|
| GET  | /dispatches | 派工列表 | dispatch.read |
| GET  | /dispatches/{id} | 詳情 | dispatch.read |
| POST | /dispatches/{id}/cancel | 取消派工 | dispatch.manage |
| GET  | /technicians | 技術員清單 | tech.read |
| POST | /technicians | 新增 | tech.manage |
| GET  | /technicians/{id} | 詳情（含技能） | tech.read |
| PUT  | /technicians/{id} | 編輯 | tech.manage |
| GET  | /technicians/{id}/schedule | 行事曆 / 工作量 | tech.read |
| GET  | /technicians/available | 推薦可派工技術員 `?category=&area=&time=` | dispatch.manage |
| POST | /technicians/{id}/location | 上傳位置（外勤 PWA） | wo.field |
| GET  | /skills | 技能清單 | tech.read |
| POST | /skills | 建立 | tech.manage |
| GET  | /service-areas | 服務區 | tech.read |
| POST | /service-areas | 建立 | tech.manage |

### 5.7 SLA

| 方法 | 路徑 | 用途 | 權限 |
|------|------|------|------|
| GET  | /sla/policies | 政策列表 | sla.read |
| POST | /sla/policies | 建立 | sla.manage |
| PUT  | /sla/policies/{id} | 編輯 | sla.manage |
| DELETE | /sla/policies/{id} | 停用 | sla.manage |
| GET  | /sla/instances | 進行中 SLA | sla.read |
| GET  | /sla/breaches | 違反紀錄 | sla.read |
| GET  | /sla/dashboard | 統計（達成率） | sla.read |

### 5.8 通知

| 方法 | 路徑 | 用途 | 即時 |
|------|------|------|------|
| GET  | /notifications | 我的通知 | - |
| GET  | /notifications/unread-count | 未讀數 | - |
| POST | /notifications/{id}/read | 標已讀 | - |
| POST | /notifications/read-all | 全部已讀 | - |
| POST | /notifications/push-subscription | 註冊 Web Push | - |

### 5.9 報表

| 方法 | 路徑 | 用途 | 權限 |
|------|------|------|------|
| GET | /reports/dashboard | 首頁 KPI | report.read |
| GET | /reports/work-orders/summary | 工單統計（依狀態、優先序、類別） | report.read |
| GET | /reports/sla/achievement | SLA 達成率 | report.read |
| GET | /reports/technicians/performance | 技術員績效 | report.read |
| GET | /reports/customers/ranking | 客戶報修排行 | report.read |
| GET | /reports/sales/orders | 業績統計 | report.read |
| GET | /reports/export | 匯出 Excel `?type=...` | report.export |

### 5.10 LINE Webhook / LIFF

| 方法 | 路徑 | 用途 | 權限 |
|------|------|------|------|
| POST | /line/webhook | LINE 平台 webhook（含 signature 驗證） | 公開 |
| GET  | /line/bind/qrcode | 取得綁定 QR / 連結 | 已登入 / 公開 |
| POST | /line/bind | 綁定 `{otp,line_user_id}` | 公開（限時 token） |
| POST | /line/unbind | 解綁 | 已登入 |
| GET  | /liff/work-orders/my | LIFF：客戶查自己的工單 | LIFF token |
| GET  | /liff/work-orders/{id} | LIFF：工單詳情 | LIFF token |

### 5.11 檔案

| 方法 | 路徑 | 用途 |
|------|------|------|
| POST | /files/presigned-upload | 取得 S3/Blob 上傳網址 `{filename,content_type,owner_type,owner_id}` |
| POST | /files/upload | 直接代理上傳（後備） |
| GET  | /files/{id}/download-url | 取得下載 URL（短期簽章） |
| DELETE | /files/{id} | 刪除 |

### 5.12 系統設定

| 方法 | 路徑 | 用途 | 權限 |
|------|------|------|------|
| GET  | /settings/dicts | 字典查詢 `?category=` | 已登入 |
| POST | /settings/dicts | 新增字典項 | system.manage |
| PUT  | /settings/dicts/{id} | 編輯 | system.manage |
| GET  | /settings/sequence-preview | 預覽下一個編號 | system.manage |
| GET  | /audit-logs | 稽核紀錄 | audit.read |

### 5.13 WebSocket

| 路徑 | 用途 |
|------|------|
| WS `/ws/notifications?token=<JWT>` | 推送通知 / 工單事件 |

---

## 6. 即時通訊設計

### 6.1 架構

```
Browser ── WebSocket ──> FastAPI (uvicorn)
                              │
                              ├── ConnectionManager（記憶體：user_id → [ws...]）
                              │
                              └── Redis Pub/Sub
                                  channel: ws:user:{user_id}
                                  channel: ws:broadcast
```

> 多實例部署時，**每個 FastAPI 實例都訂閱 Redis 對應 channel**；當服務 A 收到事件需推給 user 42，發布到 `ws:user:42`；訂閱該 channel 的所有實例（包含 user 42 所連的 B 實例）會推送到對應的 WebSocket。

### 6.2 認證

- 連線 URL 附帶 `?token=<access_token>`（短期 JWT）
- `accept()` 前驗證 token，失敗 → `close(code=4401)`
- 連線後啟動 30 秒 ping/pong；若 60 秒沒回應強制斷線

### 6.3 事件類型（前後端共識）

| 事件 | Payload（精簡） |
|------|-----------------|
| `work_order.created` | `{id, no, title, priority, customer_id}` |
| `work_order.assigned` | `{id, no, technician_id, scheduled_start_at}` |
| `work_order.status_changed` | `{id, from, to, by, at}` |
| `work_order.commented` | `{id, comment_id, by, content}` |
| `dispatch.accepted` / `dispatch.declined` | `{work_order_id, technician_id, reason?}` |
| `sla.warning` | `{work_order_id, stage, remaining_minutes}` |
| `sla.breached` | `{work_order_id, stage, over_minutes}` |
| `notification.new` | 通知物件 |
| `system.maintenance` | `{message, scheduled_at}` |

訊息格式：
```json
{ "event": "work_order.assigned", "data": { ... }, "ts": "2026-05-14T08:21:00Z" }
```

### 6.4 重連策略（前端）

- 採用 `@vueuse/core` 的 `useWebSocket`，啟用 `autoReconnect: { retries: -1, delay: 1000, onFailed }`
- 退避：1s → 2s → 4s → 8s（上限 30s）
- 重連時帶上 `last_event_ts`；伺服器可選擇從 `notifications` 補推未讀

### 6.5 連線管理虛擬碼（後端）

```
ConnectionManager:
    on_connect(user_id, ws):
        connections[user_id].append(ws)
        subscribe Redis channel ws:user:{user_id} (僅首次)
    on_disconnect(user_id, ws):
        connections[user_id].remove(ws)
        if empty: unsubscribe channel
    push(user_id, event, data):
        publish Redis ws:user:{user_id}, payload
    on_redis_message(payload):
        for ws in connections[user_id]:
            ws.send_json(payload)
```

---

## 7. 工單狀態機實作策略

### 7.1 狀態與轉換

```
        ┌──────┐
        │ new  │
        └──┬───┘
   assign │
        ┌──▼─────────┐  accept   ┌──────────────┐
        │ assigned   ├──────────►│ accepted     │
        └──┬─────────┘           └──┬───────────┘
   decline │                     start │
        ┌──▼─────────┐           ┌────▼────────┐
        │ new (重派) │           │ in_progress │
        └────────────┘           └──┬──────┬───┘
                          hold   │      │ done
                            ┌────▼─┐ ┌──▼───────┐
                            │ on_hold │ completed │
                            └──┬───┘ └──┬───────┘
                       resume │        │ close
                              ▼        ▼
                         in_progress  closed
                                       │ reopen
                                       ▼
                                   in_progress

   * 任意非終態 → cancelled（需 wo.cancel 權限）
```

### 7.2 套件選型

- **使用 `transitions` (PyPI)**：宣告式定義 events & transitions、支援 callbacks、易於序列化。
- 自製 State Pattern 作備援（若 transitions 不夠彈性）。

### 7.3 並發控制

1. **樂觀鎖**：`work_orders.version` 欄位；每次更新 `UPDATE ... WHERE id=? AND version=?`，影響列數 = 0 → 拋 `ConcurrentModificationError(409)`。
2. **資料庫交易**：狀態轉換 + 寫入 `work_order_logs` 必須在同一 transaction。
3. **派工搶單**：`dispatches` 的 `is_active = TRUE` 加上 `UNIQUE` 索引，從根本防止同一工單兩筆 active 派工。

### 7.4 搶單防呆虛擬碼

```
async def assign_work_order(wo_id, technician_id, current_user):
    async with db.begin() as tx:                       # 開始交易
        wo = await tx.fetch_one(
            "SELECT * FROM work_orders WHERE id=:id FOR UPDATE", id=wo_id
        )                                              # 行鎖
        if wo.status not in ("new", "assigned"):
            raise BadStateError("該工單目前狀態不可派工")

        fsm = WorkOrderFSM(state=wo.status)            # 載入狀態機
        fsm.assign(technician_id=technician_id, actor=current_user)

        # 1) 將舊 active dispatch 設為 inactive
        await tx.execute(
            "UPDATE dispatches SET is_active=FALSE WHERE work_order_id=:wo AND is_active=TRUE",
            wo=wo_id,
        )
        # 2) 新增 active dispatch（unique index 防併發雙寫）
        try:
            await tx.execute(
                "INSERT INTO dispatches(work_order_id, technician_id, dispatched_by, is_active) "
                "VALUES(:wo,:tech,:by,TRUE)",
                wo=wo_id, tech=technician_id, by=current_user.id,
            )
        except UniqueViolation:
            raise ConflictError("已有其他人正在派工，請重試")

        # 3) 樂觀鎖更新工單
        rows = await tx.execute(
            "UPDATE work_orders SET status=:s, assigned_to=:t, version=version+1, updated_at=NOW() "
            "WHERE id=:id AND version=:v",
            s=fsm.state, t=technician_id, id=wo_id, v=wo.version,
        )
        if rows == 0:
            raise ConcurrentModificationError("工單已被他人修改，請重新整理")

        # 4) 寫入異動紀錄
        await insert_log(tx, wo_id, "assigned", from_value=wo.status, to_value=fsm.state)

        # 5) commit 後再發事件（避免事務外因失敗誤推）
        tx.on_commit(lambda: enqueue_notify("work_order.assigned", wo_id, technician_id))
```

### 7.5 技術員接單虛擬碼

```
async def technician_accept(wo_id, technician_id):
    async with db.begin() as tx:
        # 鎖最新 active dispatch
        d = await tx.fetch_one(
            "SELECT * FROM dispatches WHERE work_order_id=:w AND is_active=TRUE FOR UPDATE",
            w=wo_id,
        )
        if d is None or d.technician_id != technician_id:
            raise ForbiddenError("此工單未派給你")
        if d.status != "pending":
            raise BadStateError("已處理過")

        await tx.execute(
            "UPDATE dispatches SET status='accepted', accepted_at=NOW() WHERE id=:id",
            id=d.id,
        )
        # 工單狀態 assigned → accepted（樂觀鎖）
        await transition_wo(tx, wo_id, event="accept")
```

---

## 8. SLA 計時實作策略

### 8.1 觸發 vs. 掃描

- **建立 SLA 實例**：工單 `created` 時，依規則匹配最高優先 `sla_policy`，**即時計算** `respond_due_at / arrive_due_at / resolve_due_at`（套用營業時間）。
- **狀態轉換時即時更新**：
  - 受理（assigned）→ 設定 `respond_done_at`
  - 到場（check-in）→ 設定 `arrive_done_at`
  - 完工（completed）→ 設定 `resolve_done_at`，計算 met / breached
  - 暫停（on_hold）→ 記 `paused_at`
  - 恢復 → 累加 `paused_seconds`，並重新計算 `*_due_at`
- **背景掃描（Celery Beat）**：
  - 每 1 分鐘掃 `sla_instances` 中 `status='active'` 且 `*_due_at` 即將到期或已過期
  - 在到期前 30 / 15 / 5 分鐘推 `sla.warning`
  - 過期則寫入 `sla_breaches` 並推 `sla.breached`

### 8.2 營業時間處理

- 政策的 `business_hours` JSON：每週 7 天的 `[start,end]`，假日另存於 `system_dicts` 類別 `holiday`
- 演算法：把「分鐘」加到 `started_at`，逐段攤分到營業時段，跳過非營業時間與假日
- 使用 Python 函式 `add_business_minutes(start_dt, minutes, policy)`，輸入輸出皆 UTC，內部以 `Asia/Taipei` 換算
- 高效實作：將營業時間轉成 (UTC start, UTC end) 區段清單，計算到期日

### 8.3 暫停計時

- `pause_on_status` 中的狀態（預設 `on_hold`）：
  - 進入時記 `paused_at`
  - 離開時：`paused_seconds += now - paused_at`，並把所有未完成的 `*_due_at` 加上等量秒數

### 8.4 時區策略

- **伺服器一律 UTC**：DB 用 `TIMESTAMPTZ`、Python `datetime` 帶 `tzinfo=UTC`
- **計算營業時間時轉 `Asia/Taipei`**：使用 `zoneinfo.ZoneInfo("Asia/Taipei")`
- **API 回傳 ISO8601 含時區**：`2026-05-14T08:21:00+00:00`
- **前端 dayjs 設定 plugin `utc` + `timezone`**：顯示時呼叫 `.tz('Asia/Taipei').format('YYYY-MM-DD HH:mm')`

### 8.5 Celery Beat 設定示意

```python
# celery_app.py
celery.conf.beat_schedule = {
    "sla-scan-every-minute": {
        "task": "app.tasks.sla_tasks.scan_sla",
        "schedule": crontab(minute="*"),
    },
    "sla-warn-upcoming": {
        "task": "app.tasks.sla_tasks.warn_upcoming",
        "schedule": crontab(minute="*/5"),
    },
    "cleanup-expired-tokens": {
        "task": "app.tasks.cleanup_tasks.purge_tokens",
        "schedule": crontab(hour="3", minute="0"),
    },
}
```

---

## 9. LINE 整合設計

### 9.1 接收訊息 → 自動建單流程

```
[客戶 LINE 訊息]
      │
POST /api/v1/line/webhook  ── 驗 signature ──> 解析 events
      │
      ▼
找 line_users by line_user_id
      │
      ├─ 未綁定 ──> 回覆 Flex Message：歡迎 + 綁定按鈕（OTP）
      │
      ├─ 已綁定（contact_id 已關聯客戶）
      │       │
      │       ├─ 文字訊息 ──> 紀錄 line_messages
      │       │              關鍵字判斷（報修 / 進度 / 取消）
      │       │              若為「報修」→ 進入建單對話：
      │       │                  逐步詢問：問題類別 / 描述 / 地址 / 期望時間
      │       │                  以 Redis 暫存對話狀態 (line_session:{line_user_id})
      │       │                  完成 → 建立 work_order (source='line')
      │       │                       → 回覆 Flex（含工單號 + LIFF 連結）
      │       │
      │       ├─ 圖片 ──> 下載至 S3，掛到當前 session 的草稿工單附件
      │       │
      │       └─ Postback（按鈕） ──> 對應動作（確認 / 取消 / 查詢）
```

### 9.2 派工通知

- **首選 Push Message**（透過 line-bot-sdk）：可發送 Flex Message，內含工單詳情 + LIFF 連結
- **LINE Notify**：作為個人技術員額外通知通道（需技術員自行授權）
- 傳送時機：派工 / 改派 / 狀態變更 / SLA 即將違反
- 透過 Celery 非同步發送，失敗重試 3 次

### 9.3 LIFF（客戶端網頁）

- LIFF App 註冊兩個畫面：
  - `liff/my-orders`：客戶查自己工單列表
  - `liff/order/:id`：詳情頁（含進度條、技術員資訊、簽收）
- 啟動時 `liff.init()` → `liff.getIDToken()` → 後端驗證 → 換 JWT
- 不需登入帳號（已透過 LINE 身分綁定）

### 9.4 綁定機制

```
情境 A：員工綁定（用於收派工通知）
  1. 員工於系統設定頁點「綁定 LINE」
  2. 後端產生短期 OTP（5 分鐘），回傳 QR Code（內含 LINE bot 加好友 + OTP）
  3. 員工掃 QR、加好友、傳 OTP 給 Bot
  4. Bot 收訊 → 驗 OTP → 寫入 line_users(user_id=..., status='bound')

情境 B：客戶綁定（用於報修 / LIFF）
  1. 業務後台對客戶聯絡人發送「LINE 綁定邀請」
  2. 系統以 Email/SMS 寄送專屬連結（含 token）或產生 QR
  3. 客戶加好友後傳 token 給 Bot
  4. Bot 驗證 → 寫入 line_users(contact_id=..., status='bound')

情境 C：客戶主動加好友
  1. 加好友後 Bot 自動發歡迎訊息，請輸入「公司統編 + 聯絡人姓名」
  2. Bot 嘗試比對 contacts，若唯一吻合 → 進入 OTP 驗證流程
  3. 否則轉人工
```

### 9.5 簽章驗證（重要）

```
從 Header 取 X-Line-Signature
本地：base64(hmac_sha256(channel_secret, raw_body))
不一致 → 立即 401，且不解析 body
```

---

## 10. PWA 設計

### 10.1 Service Worker 策略（vite-plugin-pwa + Workbox）

| 資源類型 | 策略 |
|---------|------|
| 應用殼層 (HTML/JS/CSS) | `precache` + `NetworkFirst`（fallback to cache） |
| 靜態圖片 / icon | `CacheFirst`（30 天） |
| API GET（清單、字典） | `StaleWhileRevalidate` + IndexedDB 快取（短期） |
| API GET（工單詳情 - 我的任務） | `NetworkFirst`，timeout 3 秒 fallback |
| API POST / PUT / DELETE | **不快取**，離線時放入 BackgroundSync queue |

### 10.2 離線能力（外勤情境）

- 技術員上工前自動同步「今日工單」到 IndexedDB
- 離線時：
  - 可瀏覽自己的工單清單與詳情
  - 可填寫到場 / 完工表單 → 寫入本地佇列
  - 拍照存入本地 IndexedDB（base64 或 Blob）
- 回到連線：BackgroundSync 觸發，依序送出佇列；衝突採「以伺服器為準 + 顯示差異」

### 10.3 Web Push

```
前端：
  1. 註冊 SW（pwa register）
  2. 取得 PushManager → 訂閱 (applicationServerKey: VAPID public key)
  3. POST /notifications/push-subscription { endpoint, p256dh, auth }

後端：
  1. 用 pywebpush 套件，憑 VAPID 私鑰簽署訊息
  2. 推送：派工 / SLA 即將違反 / 系統公告
  3. 失敗（410 Gone）→ 刪除訂閱
```

### 10.4 安裝引導

- 偵測 `beforeinstallprompt` 事件，於第二次造訪時顯示「加到主畫面」浮動按鈕
- iOS 不支援該事件：顯示 instruction modal「請點分享 → 加到主畫面」

### 10.5 iOS 注意事項

| 限制 | 處理 |
|------|------|
| 不支援 Web Push（iOS 16.4 之後支援但僅限「加入主畫面」後） | 引導使用者先加到主畫面，再請求通知權限 |
| Service Worker 儲存有上限且可能被清除 | 不存放關鍵未上傳資料超過 7 天，重要資料維持「先送出再離線」 |
| Safari 私密模式禁用 IndexedDB | 降級提示 |
| Push 圖示與標題顯示限制 | 通知 payload 保持極簡 |

### 10.6 manifest.webmanifest 範例

```json
{
  "name": "JX SRP 派工系統",
  "short_name": "JX SRP",
  "start_url": "/field/",
  "scope": "/field/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#1d4ed8",
  "lang": "zh-Hant",
  "icons": [
    {"src":"/icons/icon-192.png","sizes":"192x192","type":"image/png"},
    {"src":"/icons/icon-512.png","sizes":"512x512","type":"image/png"},
    {"src":"/icons/maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}
  ]
}
```

---

## 11. 安全設計

### 11.1 認證（JWT 雙 token）

| Token | 存放 | 有效期 | 用途 |
|-------|------|--------|------|
| Access Token | Memory / Pinia | 15 分鐘 | 每次 API 呼叫 |
| Refresh Token | HttpOnly Cookie（Secure, SameSite=Strict） | 7 天 | 換 access token |

- Access Token 包含：`sub, username, roles, permissions, exp, iat, jti`
- 簽章：`HS256`（單體服務）或 `RS256`（未來分散時改）
- Refresh Token 寫入 Redis（key: `refresh:{jti}`）；登出時刪除 → 立即失效
- 同帳號多裝置允許多 refresh，列表可查（個人設定頁）

### 11.2 授權（RBAC + 資料範圍）

- **權限碼**：細粒度，如 `wo.read`、`wo.assign`、`wo.close`
- **角色**：預設 `admin`, `manager`, `sales`, `dispatcher`, `technician`, `viewer`
- **資料範圍（Data Scope）**：
  - `all`：全部資料
  - `dept`：本部門 + 下級部門
  - `self`：僅自己建立 / 負責
- 實作：每個查詢透過 `apply_scope(query, current_user, scope_field='owner_user_id')` 自動加 WHERE

```
範例：sales 角色，scope='dept'
  SELECT * FROM customers
   WHERE owner_user_id IN (SELECT id FROM users WHERE department_id IN (1,2,3))
```

### 11.3 密碼 / 敏感資料

- 密碼：Argon2id（passlib），參數 `time_cost=3, memory_cost=64MB, parallelism=4`
- 客戶手機 / Email：可選 **應用層 AES-256-GCM 加密**（金鑰存 KMS / Key Vault）
  - 缺點：無法 LIKE，需建立 `phone_hash` 欄位供查詢
  - MVP 折衷：**僅在 audit_logs.before_data / after_data 內做欄位遮蔽**，DB 本身先不加密；雲端 RDS 開啟「靜態加密」
- TLS：全程 HTTPS（雲端 ALB / Application Gateway / Cloud LB 終止）

### 11.4 速率限制（slowapi）

| 端點 | 限制 |
|------|------|
| /auth/login | 5 次 / 分鐘 / IP，連續失敗鎖定 |
| /auth/forgot-password | 3 次 / 小時 / IP |
| /line/webhook | 不限（依 LINE） |
| 一般 API | 60 次 / 分鐘 / user |

### 11.5 CORS

- 後端僅允許前端 origin（環境變數）
- `Access-Control-Allow-Credentials: true`（為 refresh cookie）
- 開發環境列入 `http://localhost:5173`

### 11.6 輸入 / 注入防護

- **Pydantic v2** 嚴格驗證每個欄位（max_length、pattern、min/max）
- SQL：**絕對使用 ORM / 參數化查詢**，禁止字串拼接
- XSS：前端輸出全部走 Vue 模板（已自動轉義），富文本欄位走 DOMPurify 白名單
- CSRF：對 cookie-based 端點（refresh）使用 `SameSite=Strict` + 自訂 header `X-CSRF`；JWT 透過 Authorization header 天然免疫

### 11.7 上傳檔案

- 走 S3 Presigned URL，前端直傳 → 後端只記錄 metadata
- 限制 MIME（白名單）、大小（10 MB / 圖；50 MB / 文件）
- 上傳完成後，後端非同步驗證實際 MIME（防偽副檔名）
- 圖片啟動 Lambda / Function 自動產生縮圖

### 11.8 稽核

- Middleware 自動記錄：所有 `POST/PUT/DELETE` 的 user、ip、path、status、duration
- 敏感欄位 Diff 寫 `before_data / after_data`（自動遮蔽密碼）

---

## 12. 部署與環境

### 12.1 Docker Compose（開發環境）

```yaml
# docker-compose.dev.yml
version: "3.9"
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: jxsrp
      POSTGRES_PASSWORD: jxsrp_dev
      POSTGRES_DB: jxsrp
    ports: ["5432:5432"]
    volumes:
      - pg_data:/var/lib/postgresql/data

  redis:
    image: redis:7.2-alpine
    ports: ["6379:6379"]

  app:
    build: ./backend
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    env_file: ./backend/.env
    ports: ["8000:8000"]
    depends_on: [postgres, redis]
    volumes:
      - ./backend:/code

  worker:
    build: ./backend
    command: celery -A app.core.celery_app worker -l info -Q default,notify,sla
    env_file: ./backend/.env
    depends_on: [postgres, redis]

  scheduler:
    build: ./backend
    command: celery -A app.core.celery_app beat -l info
    env_file: ./backend/.env
    depends_on: [postgres, redis]

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    command: npm run dev -- --host
    ports: ["5173:5173"]
    volumes:
      - ./frontend:/app
      - /app/node_modules

volumes:
  pg_data:
```

### 12.2 環境變數（.env.example）

```ini
# === App ===
APP_ENV=development
APP_NAME=JX-SRP
APP_BASE_URL=http://localhost:8000
FRONTEND_BASE_URL=http://localhost:5173
TIMEZONE=Asia/Taipei
LOG_LEVEL=INFO

# === Security ===
JWT_SECRET_KEY=change-me-32-bytes-min
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
PASSWORD_HASH_SCHEME=argon2
ENCRYPTION_KEY=base64-32-bytes

# === Database ===
DATABASE_URL=postgresql+asyncpg://jxsrp:jxsrp_dev@postgres:5432/jxsrp
DATABASE_URL_SYNC=postgresql+psycopg://jxsrp:jxsrp_dev@postgres:5432/jxsrp
DB_POOL_SIZE=10
DB_MAX_OVERFLOW=20

# === Redis / Celery ===
REDIS_URL=redis://redis:6379/0
CELERY_BROKER_URL=redis://redis:6379/1
CELERY_RESULT_BACKEND=redis://redis:6379/2

# === CORS ===
CORS_ALLOW_ORIGINS=http://localhost:5173

# === Storage ===
STORAGE_BACKEND=s3       # s3 | azure_blob | gcs | local
S3_BUCKET=jx-srp-files
S3_REGION=ap-northeast-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=

# === Email ===
EMAIL_BACKEND=ses
SES_REGION=ap-northeast-1
EMAIL_FROM=no-reply@jinher.com.tw

# === LINE ===
LINE_CHANNEL_ID=
LINE_CHANNEL_SECRET=
LINE_CHANNEL_ACCESS_TOKEN=
LINE_LIFF_ID=

# === Web Push (VAPID) ===
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@jinher.com.tw

# === Sentry ===
SENTRY_DSN=
```

### 12.3 雲端服務對應

| 類別 | AWS | Azure | GCP |
|------|-----|-------|-----|
| 容器 | ECS Fargate（背景 worker / scheduler 同樣用 Fargate） | Container Apps | Cloud Run + Cloud Run Jobs |
| 反向代理 / TLS | ALB | Application Gateway | Cloud Load Balancer |
| 資料庫 | RDS PostgreSQL（Multi-AZ） | Azure Database for PostgreSQL Flexible | Cloud SQL PostgreSQL |
| 快取 | ElastiCache Redis | Azure Cache for Redis | Memorystore Redis |
| 物件儲存 | S3 + CloudFront | Blob Storage + Front Door | Cloud Storage + Cloud CDN |
| 秘鑰 | Secrets Manager / Parameter Store | Key Vault | Secret Manager |
| 寄信 | SES | Azure Communication Services | SendGrid（第三方） |
| SMS | SNS / Pinpoint | Communication Services | Twilio（第三方） |
| 監控 / 日誌 | CloudWatch + Sentry | Application Insights + Sentry | Cloud Monitoring + Sentry |
| CDN | CloudFront | Front Door | Cloud CDN |
| 排程觸發 | EventBridge | Logic Apps / Functions | Cloud Scheduler |

> **建議**：MVP 階段一致採「**1 個服務跑 web + 多個 worker + 1 個 beat scheduler**」，DB 用單一節點（夜間備份），Redis 單節點。預估每月 USD 200 ~ 400。

---

## 13. CI / CD

### 13.1 分支策略

> **推薦：trunk-based + short-lived feature branches**
> - 小團隊（5 人）GitFlow 過度複雜
> - 主幹 `main` 永遠可部署
> - feature 分支 < 3 天合回；release 用 Git Tag (`v0.x.0`) 觸發部署
> - hotfix 直接從 `main` 切，修完合回並 cherry-pick 至前一個 tag（如需）

### 13.2 GitHub Actions 流程

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main, "feature/**", "fix/**"]
  pull_request:

jobs:
  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env: { POSTGRES_PASSWORD: test, POSTGRES_DB: jxsrp_test }
        ports: [5432:5432]
        options: >-
          --health-cmd "pg_isready" --health-interval 5s --health-timeout 3s --health-retries 10
      redis:
        image: redis:7-alpine
        ports: [6379:6379]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.11" }
      - run: pip install -U poetry
      - run: poetry install --no-root
        working-directory: backend
      - run: poetry run ruff check .
        working-directory: backend
      - run: poetry run mypy app
        working-directory: backend
      - run: poetry run alembic upgrade head
        working-directory: backend
      - run: poetry run pytest -v --cov=app --cov-report=xml
        working-directory: backend

  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20", cache: npm, cache-dependency-path: frontend/package-lock.json }
      - run: npm ci
        working-directory: frontend
      - run: npm run lint
        working-directory: frontend
      - run: npm run type-check
        working-directory: frontend
      - run: npm run test:unit
        working-directory: frontend
      - run: npm run build
        working-directory: frontend
```

### 13.3 部署 workflow（main → 自動部署 staging；tag → production）

```
build-and-push-image:
  - login ECR / ACR / Artifact Registry
  - docker build & push backend, frontend
deploy-staging (on push main):
  - update ECS service / Container App / Cloud Run revision
  - run alembic migration (one-shot task)
  - smoke test (curl /health)
deploy-production (on tag v*):
  - manual approval (Environment protection)
  - 同上流程
```

### 13.4 品質閘門（merge 前必過）

- Ruff 0 error
- Mypy 0 error（strict 部分模組）
- 後端測試覆蓋率 >= 70%
- 前端 ESLint / type-check 0 error
- PR 至少 1 人 review

---

## 14. 開發時程估算

### 14.1 假設

- 團隊：**2 後端 + 2 前端 + 1 全端**（共 5 人）
- 工時：1 人天 = 6 小時實作
- 不含需求釐清、UI 設計、跨團隊會議

### 14.2 階段與並行規劃

```
Sprint 0：環境準備（1 週）
  - DevOps：CI、雲端帳號、Docker、DB
  - 後端：FastAPI skeleton + Alembic
  - 前端：Vite + Vue3 skeleton + Element Plus + Pinia + Router
  - 全員：規範討論（命名、Git flow、Code Review）

並行軌道（Sprint 1 - 6，每 2 週一個 Sprint）：
  軌道 A（後端 1）：IAM、CRM、業務、權限 / Audit
  軌道 B（後端 2）：工單、派工、SLA、LINE
  軌道 C（前端 1）：登入、IAM、CRM、業務 UI
  軌道 D（前端 2）：工單、派工、報表 UI
  軌道 E（全端）：外勤 PWA、LIFF、WebSocket、檔案上傳
```

### 14.3 模組工時表

| 模組 | 後端 (人天) | 前端 (人天) | 備註 |
|------|-----------:|-----------:|------|
| 0. 基礎建設、CI/CD、Docker | 5 | 3 | Sprint 0 |
| 1. IAM（登入、JWT、RBAC、使用者、角色、部門） | 10 | 7 | RBAC 是後續一切前提 |
| 2. CRM（客戶、聯絡人、字典） | 6 | 5 |  |
| 3. 業務（產品、訂單、訂單明細） | 6 | 6 |  |
| 4. 工單核心（CRUD、狀態機、附件、留言） | 12 | 9 | 最複雜模組 |
| 5. 派工（技術員、技能、區域、派工 / 改派） | 8 | 6 |  |
| 6. SLA（政策、計時、Celery beat、違反） | 8 | 4 | 含營業時間演算法 |
| 7. 外勤 PWA（離線、Web Push、簽收、拍照） | 5 | 10 | 前端為主 |
| 8. 報表 / Dashboard（KPI、圖表、匯出） | 5 | 7 | echarts |
| 9. 設定 / 字典 / 編號 / 稽核日誌頁 | 3 | 4 |  |
| 10. LINE 整合（Webhook、Bot、Push、LIFF） | 10 | 6 | LIFF 前端 |
| 11. 通知中心（WebSocket、Email、In-app） | 5 | 4 |  |
| 12. 安全強化（Rate limit、加密、Audit） | 4 | 2 |  |
| 13. 測試（單元、整合、E2E） | 8 | 6 | 邊做邊寫 |
| 14. UAT / Bug fixing / 部署上線 | 6 | 6 |  |
| **小計** | **101 人天** | **85 人天** | **合計約 186 人天** |

### 14.4 時程結論

- 5 人並行：186 / 5 ≈ **37 個工作天 ≈ 7.5 週**（純實作）
- 加上 25% 緩衝、會議、bug 修復：**約 10 ~ 12 週（2.5 ~ 3 個月）**
- 建議排成 **6 個 Sprint（12 週）**：

| Sprint | 主要產出 |
|--------|---------|
| **S0（W1-2）** | 環境、CI/CD、骨架、Auth + 使用者管理可用 |
| **S1（W3-4）** | CRM、業務模組 CRUD 完成；工單 CRUD 開工 |
| **S2（W5-6）** | 工單狀態機 + 派工 + WebSocket 通知打通 |
| **S3（W7-8）** | SLA、外勤 PWA 雛型、檔案上傳、報表骨架 |
| **S4（W9-10）** | LINE Webhook + 自動建單 + LIFF + Web Push |
| **S5（W11）** | 報表完整、稽核、安全強化、UAT、Bug bash |
| **S6（W12）** | 上線部署、文件、教育訓練 |

### 14.5 建議的開發順序

1. **必先**：IAM（其餘所有模組都依賴）
2. **基礎並行**：CRM、產品 / 訂單（資料相對獨立）
3. **核心關鍵路徑**：工單 → 派工 → SLA（嚴格序列，但前端可先做骨架）
4. **依賴前面完成**：外勤 PWA（需工單 API）、LINE（需工單 API + 通知）
5. **最後收尾**：報表（需大量資料 → 後做）、安全強化、UAT

---

## 附錄 A：常用權限碼建議

```
user.read / user.create / user.update / user.delete
role.read / role.create / role.update / role.delete
dept.read / dept.create / dept.update / dept.delete
customer.read / customer.create / customer.update / customer.delete
order.read / order.create / order.update / order.delete
product.read / product.manage
wo.read / wo.create / wo.update / wo.delete / wo.assign / wo.close / wo.field / wo.cancel
dispatch.read / dispatch.manage
tech.read / tech.manage
sla.read / sla.manage
report.read / report.export
system.manage
audit.read
```

## 附錄 B：API 標準錯誤碼

| HTTP | code | 說明 |
|------|------|------|
| 400 | 4000 | 驗證失敗 |
| 401 | 4010 | 未認證 / token 過期 |
| 403 | 4030 | 無權限 |
| 404 | 4040 | 資源不存在 |
| 409 | 4090 | 衝突（樂觀鎖、重複建立） |
| 422 | 4220 | 狀態不允許 |
| 429 | 4290 | 速率限制 |
| 500 | 5000 | 伺服器錯誤 |

---

**文件結束。**
此文件作為 MVP 開發的依據；實作過程中如遇到設計上的調整（DB schema 增刪欄位、API 變更），請以 PR 方式修訂此文件並更新版本號。
agentId: a055858daf570aa0a (use SendMessage with to: 'a055858daf570aa0a' to continue this agent)
<usage>total_tokens: 54759
tool_uses: 0
duration_ms: 352863</usage>