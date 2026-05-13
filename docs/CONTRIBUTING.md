# 協作指南 (Contributing Guide)

歡迎參與 **JX SRP** 開發！本文件說明本專案的協作流程、Git 分支策略、提交規範、PR 流程，請所有開發成員遵守。

---

## 目錄

- [行為準則](#行為準則)
- [開發環境設置](#開發環境設置)
- [分支策略](#分支策略)
- [提交規範（Conventional Commits）](#提交規範conventional-commits)
- [Pull Request 流程](#pull-request-流程)
- [程式碼風格](#程式碼風格)
- [測試要求](#測試要求)
- [Code Review](#code-review)

---

## 行為準則

- 互相尊重、就事論事
- Review 評論針對程式碼，不針對人
- 任何分歧優先以「資料、規格、可讀性」為判準

---

## 開發環境設置

請參考根目錄 [README.md](../README.md#快速開始) 的「快速開始」章節。

確保本機可成功跑：
- `make up`（或 `docker compose up -d`）
- `make backend-test`
- `make frontend-test`

---

## 分支策略

採用簡化版 **Git Flow**：

| 分支 | 用途 | 來源 | 合併目標 |
| --- | --- | --- | --- |
| `main` | 穩定版（對應 production） | - | - |
| `develop` | 整合分支（對應 staging） | `main` | `main`（release 時） |
| `feature/<short-desc>` | 新功能 | `develop` | `develop` |
| `fix/<short-desc>` | Bug 修補 | `develop` | `develop` |
| `hotfix/<short-desc>` | 緊急修補 production | `main` | `main` 與 `develop` |
| `chore/<short-desc>` | 雜項（依賴、設定、文件） | `develop` | `develop` |

### 命名範例

- `feature/order-assignment-dashboard`
- `fix/login-csrf-token-missing`
- `hotfix/payment-callback-500`
- `chore/upgrade-fastapi-0.115`

---

## 提交規範（Conventional Commits）

採用 [Conventional Commits 1.0.0](https://www.conventionalcommits.org/zh-hant/v1.0.0/) 規範：

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type

| Type | 用途 |
| --- | --- |
| `feat` | 新功能 |
| `fix` | Bug 修補 |
| `docs` | 文件變更 |
| `style` | 程式碼樣式（不影響邏輯） |
| `refactor` | 重構（非新功能、非修補） |
| `perf` | 效能優化 |
| `test` | 測試 |
| `build` | 建置系統或外部依賴 |
| `ci` | CI 設定 |
| `chore` | 其他雜項 |
| `revert` | 還原先前的 commit |

### Scope（選填）

模組或元件名稱，例：`backend`、`frontend`、`auth`、`order`、`db`、`celery`、`ci`。

### 範例

```text
feat(order): 新增工單派發後的 LINE 推播通知

當主管按下「指派」按鈕後，系統會：
1. 寫入 assignment_history
2. 透過 Celery 觸發 LINE push message
3. 更新工單狀態為 ASSIGNED

Closes #142
```

```text
fix(auth): 修正 access token 過期時 refresh 流程死循環

Refs #198
```

### Breaking Change

破壞性變更請於 footer 標示：

```text
feat(api): 改用 v2 路徑

BREAKING CHANGE: /api/v1/* 已停用，請改用 /api/v2/*
```

---

## Pull Request 流程

1. **從 develop 拉新分支**
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feature/your-feature
   ```

2. **開發 + 提交**
   - 至少跑過 `make lint` 與 `make backend-test` / `make frontend-test`
   - commit message 遵循 Conventional Commits
   - 小步快走，避免單一 commit 包山包海

3. **推送 + 開 PR**
   ```bash
   git push -u origin feature/your-feature
   ```
   - PR 目標分支：`develop`
   - 使用 `.github/PULL_REQUEST_TEMPLATE.md` 模板
   - 在描述中關聯 issue（例：`Closes #123`）

4. **等待 CI 全綠**
   - backend-lint、backend-test、frontend-lint、frontend-test、security、CodeQL

5. **指定 reviewer**
   - 至少 1 位 reviewer approve
   - 後端變更指定後端 owner、前端變更指定前端 owner

6. **修改 → 推送 → 重新 review**
   - 不允許 `force push` 到已開啟 review 的 PR（會打亂 review 記錄）

7. **合併**
   - 採用 **Squash and merge**
   - 合併後刪除 feature branch

---

## 程式碼風格

### Python（Backend）

- 格式化：`black`（line length 100）
- Lint：`ruff`
- 型別：`mypy`（strict mode）
- import 排序：`ruff --select I`
- 命名：`snake_case` 變數與函式、`PascalCase` 類別、`UPPER_CASE` 常數

### TypeScript / Vue（Frontend）

- 格式化：`prettier`
- Lint：`eslint`（含 vue/recommended）
- 型別：`tsc --noEmit`
- 命名：`camelCase` 變數與函式、`PascalCase` 元件與類別、`SCREAMING_SNAKE_CASE` 常數

### 共通

- 任何檔案結尾必須有換行
- 統一使用 LF（已由 `.editorconfig` 規範）
- 不允許 `console.log` / `print` 留在 PR 中（除非有意義且有註解）

---

## 測試要求

- **新功能**：必須附對應單元測試
- **Bug 修補**：必須加上 regression test
- **覆蓋率目標**：backend 80%、frontend 70%（細節見 [04_MVP測試計畫.md](../04_MVP測試計畫.md)）
- E2E 場景變更時須更新 `04_MVP測試計畫.md`

---

## Code Review

### 作者責任

- PR 自我 review 一遍再開
- 主動回應 reviewer 評論（同意 / 不同意 / 說明）
- 不要為單一 review comment 開新討論串，盡量集中

### Reviewer 責任

- 評論用詞溫和、提供解法或方向
- 區分阻斷性（必須改）與建議性（nice to have）
- 24 小時內回應

---

## 有問題？

- 在 PR 中 @ 對應 owner
- 或於 GitHub Discussion 發文討論
- 緊急問題請走內部即時通訊群組
