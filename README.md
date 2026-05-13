# JX SRP — 業務管理及客服派工系統

> JX SRP（Sales & Repair Platform）是一套整合「業務管理」與「客服派工」的內部營運平台，提供業務團隊、客服人員、技師、主管即時協作所需的功能：客戶與商機管理、工單派發、行事曆排程、LINE Bot 通知、報表分析。

---

## 規格文件導覽

| 文件 | 內容 |
| --- | --- |
| [01_MVP規格總覽.md](./01_MVP規格總覽.md) | 產品願景、角色、模組總覽、里程碑 |
| [02_MVP詳細功能規格.md](./02_MVP詳細功能規格.md) | 每個 User Story 的功能規格、欄位、流程 |
| [03_MVP技術設計.md](./03_MVP技術設計.md) | 系統架構、資料模型、API 設計、部署架構 |
| [04_MVP測試計畫.md](./04_MVP測試計畫.md) | 測試策略、覆蓋目標、E2E 場景 |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | 一頁式架構圖（Mermaid） |
| [docs/CONTRIBUTING.md](./docs/CONTRIBUTING.md) | 開發協作規範、Git flow、Commit message |

---

## 技術棧概覽

| 層級 | 技術 |
| --- | --- |
| 前端 | Vue 3 + TypeScript + Vite + Pinia + Vue Router |
| 出版 | Nginx（production）/ Vite dev server（development） |
| 後端 | Python 3.12 + FastAPI + SQLAlchemy 2 + Pydantic v2 |
| 非同步 | Celery worker + Celery beat（排程） |
| 資料庫 | PostgreSQL 15 |
| 快取 / 佇列 | Redis 7 |
| 整合 | LINE Messaging API、AWS SES、AWS S3 |
| 監控 | Sentry、CloudWatch |
| 容器 | Docker + Docker Compose（本機）、ECS Fargate 或 EKS（雲端） |
| CI/CD | GitHub Actions |

---

## 快速開始

### 前置需求

- Docker Desktop 4.30+（含 Compose v2）
- Git
- （選用）GNU Make；Windows 可改用 PowerShell 指令
- （選用）Node.js 20+ 與 Python 3.12+（離開容器於本機跑時使用）

### 啟動步驟

```bash
# 1. 複製環境變數範例
cp .env.example .env
# Windows PowerShell：
#   Copy-Item .env.example .env

# 2. （選用）覆寫本地開發設定
cp docker-compose.override.yml.example docker-compose.override.yml

# 3. 編輯 .env，填入 JWT_SECRET、LINE_CHANNEL_*、SENTRY_DSN 等

# 4. 啟動服務（預設不含 worker）
make up
# 或：docker compose up -d

# 5. 啟動含 Celery worker / scheduler
make up-all
# 或：docker compose --profile worker up -d

# 6. 套用資料庫遷移
make migrate

# 7. 開啟瀏覽器
#   - 前端：http://localhost:8080（dev: http://localhost:5173）
#   - API：http://localhost:8000/docs
```

---

## 資料夾結構

```text
JX SRP/
├── backend/                      # FastAPI 後端骨架（由 backend agent 負責）
│   ├── app/                      # 應用程式碼
│   ├── tests/                    # pytest 測試
│   ├── alembic/                  # 資料庫遷移
│   ├── Dockerfile
│   └── pyproject.toml
├── frontend/                     # Vue 3 前端骨架（由 frontend agent 負責）
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docs/                         # 補充文件
│   ├── ARCHITECTURE.md           # 架構圖
│   └── CONTRIBUTING.md           # 協作指南
├── .github/                      # GitHub 設定
│   ├── workflows/                #   CI / CodeQL
│   │   ├── ci.yml
│   │   └── codeql.yml
│   ├── ISSUE_TEMPLATE/           #   Issue 模板
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── dependabot.yml
├── 01_MVP規格總覽.md
├── 02_MVP詳細功能規格.md
├── 03_MVP技術設計.md
├── 04_MVP測試計畫.md
├── docker-compose.yml
├── docker-compose.override.yml.example
├── .env.example
├── .editorconfig
├── .dockerignore
├── .gitignore
├── Makefile
└── README.md
```

---

## 常用指令

### Make（macOS / Linux / Git Bash）

| 指令 | 說明 |
| --- | --- |
| `make help` | 列出所有 target |
| `make up` | 啟動預設服務 |
| `make up-all` | 啟動含 worker / scheduler |
| `make down` | 停止所有容器 |
| `make logs` | 跟隨檢視日誌 |
| `make ps` | 列出服務狀態 |
| `make backend-shell` | 進入 backend 容器 |
| `make db-shell` | 進入 psql |
| `make redis-cli` | 進入 redis-cli |
| `make backend-test` | 執行 pytest |
| `make frontend-test` | 執行 vitest |
| `make migrate` | 套用所有遷移 |
| `make migrate-create name=add_user` | 建立新遷移 |
| `make lint` | 程式碼風格檢查 |
| `make format` | 自動格式化 |

### PowerShell（Windows）

| 指令 | 說明 |
| --- | --- |
| `docker compose up -d` | 啟動預設服務 |
| `docker compose --profile worker up -d` | 啟動含 worker / scheduler |
| `docker compose down` | 停止所有容器 |
| `docker compose logs -f --tail=200` | 跟隨檢視日誌 |
| `docker compose ps` | 列出服務狀態 |
| `docker compose exec backend /bin/sh` | 進入 backend 容器 |
| `docker compose exec db psql -U jxsrp -d jxsrp` | 進入 psql |
| `docker compose exec redis redis-cli` | 進入 redis-cli |
| `docker compose exec backend pytest -v` | 執行 pytest |
| `docker compose exec frontend npm run test` | 執行 vitest |
| `docker compose exec backend alembic upgrade head` | 套用所有遷移 |
| `docker compose exec backend alembic revision --autogenerate -m "add_user"` | 建立新遷移 |

---

## 開發流程

1. **分支策略**：`main`（穩定）、`develop`（整合）、`feature/*`、`fix/*`、`hotfix/*`
2. **建立 Issue**：使用 `.github/ISSUE_TEMPLATE` 內的模板
3. **開發**：從 `develop` 建立 `feature/<short-desc>` 分支
4. **提交**：遵循 [Conventional Commits](https://www.conventionalcommits.org/)（詳見 [docs/CONTRIBUTING.md](./docs/CONTRIBUTING.md)）
5. **發 PR**：使用 PR 模板，確保 CI 全綠才能合併
6. **CI 檢查**：lint、test、security 三組 job，必須全部通過
7. **合併**：採用 squash merge 進入 `develop`；release 由 `develop` 合併到 `main`

---

## 相關連結

- [FastAPI 官方文件](https://fastapi.tiangolo.com/)
- [Vue 3 官方文件](https://vuejs.org/)
- [Celery 文件](https://docs.celeryq.dev/)
- [LINE Messaging API](https://developers.line.biz/en/docs/messaging-api/)
- [AWS ECS Fargate](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html)

---

## 授權

Copyright © 2026 JX SRP. All rights reserved.
