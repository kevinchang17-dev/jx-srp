# =====================================================================
# JX SRP - Makefile
# Windows 使用者：請安裝 GNU Make（chocolatey: `choco install make`），
# 或使用 mingw32-make。亦可參考 README 的 PowerShell 對應指令。
# =====================================================================

# 預設 shell（Windows + Git Bash / WSL 友善）
SHELL := /bin/sh

# Docker Compose 指令（v2 plugin 形式）
COMPOSE := docker compose

.PHONY: help
help: ## 顯示所有可用指令
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z0-9_.-]+:.*?## / {printf "  \033[36m%-22s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

# ---------------------------------------------------------------------
# Compose 服務管理
# ---------------------------------------------------------------------

.PHONY: up
up: ## 啟動預設服務（db/redis/backend/frontend）
	$(COMPOSE) up -d

.PHONY: up-all
up-all: ## 啟動全部服務（含 worker / scheduler）
	$(COMPOSE) --profile worker up -d

.PHONY: down
down: ## 停止並移除所有容器
	$(COMPOSE) --profile worker down

.PHONY: restart
restart: ## 重啟所有服務
	$(COMPOSE) restart

.PHONY: logs
logs: ## 跟隨檢視所有服務日誌
	$(COMPOSE) logs -f --tail=200

.PHONY: ps
ps: ## 列出執行中的服務狀態
	$(COMPOSE) ps

.PHONY: build
build: ## 重新建置 backend 與 frontend 映像
	$(COMPOSE) build

# ---------------------------------------------------------------------
# Shell / 容器內互動
# ---------------------------------------------------------------------

.PHONY: backend-shell
backend-shell: ## 進入 backend 容器 shell
	$(COMPOSE) exec backend /bin/sh

.PHONY: db-shell
db-shell: ## 進入 PostgreSQL psql 介面
	$(COMPOSE) exec db psql -U $${POSTGRES_USER:-jxsrp} -d $${POSTGRES_DB:-jxsrp}

.PHONY: redis-cli
redis-cli: ## 進入 redis-cli
	$(COMPOSE) exec redis redis-cli

# ---------------------------------------------------------------------
# 測試
# ---------------------------------------------------------------------

.PHONY: backend-test
backend-test: ## 執行 backend pytest
	$(COMPOSE) exec backend pytest -v

.PHONY: frontend-test
frontend-test: ## 執行 frontend vitest
	$(COMPOSE) exec frontend npm run test

# ---------------------------------------------------------------------
# 資料庫遷移（Alembic）
# ---------------------------------------------------------------------

.PHONY: migrate
migrate: ## 套用所有資料庫遷移
	$(COMPOSE) exec backend alembic upgrade head

.PHONY: migrate-create
migrate-create: ## 建立新的遷移檔；使用 `make migrate-create name=描述`
	@if [ -z "$(name)" ]; then echo "Usage: make migrate-create name=<description>"; exit 1; fi
	$(COMPOSE) exec backend alembic revision --autogenerate -m "$(name)"

.PHONY: migrate-down
migrate-down: ## 回退一個 migration
	$(COMPOSE) exec backend alembic downgrade -1

# ---------------------------------------------------------------------
# 程式碼品質
# ---------------------------------------------------------------------

.PHONY: lint
lint: ## 執行 backend + frontend lint
	$(COMPOSE) exec backend ruff check .
	$(COMPOSE) exec backend black --check .
	$(COMPOSE) exec frontend npm run lint

.PHONY: format
format: ## 自動格式化（black / ruff --fix / prettier）
	$(COMPOSE) exec backend ruff check --fix .
	$(COMPOSE) exec backend black .
	$(COMPOSE) exec frontend npm run format

# ---------------------------------------------------------------------
# 清理
# ---------------------------------------------------------------------

.PHONY: clean
clean: ## 移除容器、網路與 volume（資料會清空，請小心）
	$(COMPOSE) --profile worker down -v

.PHONY: prune
prune: ## docker system prune（清掉 dangling images）
	docker system prune -f
