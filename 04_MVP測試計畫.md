# MVP 測試計畫與驗收條件範本

**專案名稱**：JX SRP「業務管理及客服派工系統」
**文件版本**：v1.0
**適用階段**：MVP（最小可行產品）
**撰寫角色**：QA Engineer
**最後更新**：2026-05-14

---

## 文件目錄

1. [測試策略總覽](#1-測試策略總覽)
2. [測試工具鏈確認](#2-測試工具鏈確認)
3. [各模組測試重點](#3-各模組測試重點)
4. [高優先級驗收條件範本（Given-When-Then）](#4-高優先級驗收條件範本given-when-then)
5. [效能測試計畫](#5-效能測試計畫)
6. [安全測試清單](#6-安全測試清單)
7. [CI/CD 測試管線設計](#7-cicd-測試管線設計)
8. [測試資料策略](#8-測試資料策略)
9. [UAT 計畫](#9-uat-計畫)
10. [缺陷管理流程](#10-缺陷管理流程)
11. [上線檢核表（Release Checklist）](#11-上線檢核表release-checklist)

---

## 1. 測試策略總覽

### 1.1 測試金字塔

```
            /\
           /  \      E2E (10%)        ← Playwright，關鍵流程
          /----\
         /      \    整合 (30%)        ← API + DB + LINE Webhook
        /--------\
       /          \  單元 (60%)        ← 純函式 / 服務層 / Vue 元件
      /____________\
```

| 層級 | 比例 | 目標覆蓋率 | 執行頻率 | 平均耗時 |
|------|------|-----------|---------|---------|
| **單元測試（Unit）** | 60% | 後端行覆蓋率 ≥ 80%；前端 ≥ 70% | 每次 commit / PR | < 5 分鐘 |
| **整合測試（Integration）** | 30% | 關鍵 API 端點 100%；DB 交易場景 ≥ 90% | 每次 PR | < 15 分鐘 |
| **端對端測試（E2E）** | 10% | 核心使用者流程（USx-01、03、05、08、10）100% | Merge to develop / main | < 30 分鐘 |

### 1.2 角色與責任（RACI）

| 測試類型 | 開發人員 | QA | PO/業務 |
|---------|---------|-----|---------|
| 單元測試 | **R（撰寫 + 維護）** | C（審查覆蓋率） | I |
| 整合測試 | R（API 整合） | **R（場景設計）** | C |
| E2E 測試 | C | **R（撰寫腳本 + 維護）** | C（提供場景） |
| 效能測試 | C | **R** | I |
| 安全測試 | C（修補） | **R（執行）** | I |
| UAT | A（支援） | **R（協調）** | **R（驗收）** |
| 缺陷管理 | R（修復） | **R（追蹤）** | C（優先級確認） |

**R = Responsible（負責執行）、A = Accountable（負最終責任）、C = Consulted（諮詢）、I = Informed（知會）**

### 1.3 退出標準（Definition of Done for Testing）

- 所有 P0 缺陷：100% 修復並驗證
- P1 缺陷：≥ 95% 修復；剩餘需有 Workaround
- 單元覆蓋率達標
- 全部 E2E P0 案例通過
- 效能測試達基準
- 安全掃描無 High / Critical 風險

---

## 2. 測試工具鏈確認

### 2.1 後端工具鏈

| 工具 | 角色 | 整合方式 |
|------|------|---------|
| **pytest** | 測試框架核心 | `pytest.ini` 設定 markers（unit、integration、slow）；CI 階段分別執行 |
| **pytest-asyncio** | 非同步測試 | FastAPI 路由與 async DB session 測試使用 `@pytest.mark.asyncio` |
| **httpx (TestClient)** | API 整合測試 | `AsyncClient(app=app, base_url="http://test")`，繞過真實網路 |
| **Testcontainers** | 真實 PostgreSQL/Redis | fixture 啟動容器，避免 SQLite 行為差異；CI 用 Docker-in-Docker |
| **Faker** | 假資料產生 | 配合 zh_TW locale 產生中文姓名、地址、電話 |
| **Factory Boy** | 物件工廠 | 定義 `CustomerFactory`、`TicketFactory`、`UserFactory` 等 |
| **coverage.py** | 覆蓋率分析 | 與 pytest 整合 (`pytest --cov`)；CI 上傳 Codecov |
| **ruff / black** | 程式風格 | pre-commit hook；CI lint 階段 |
| **mypy** | 型別檢查 | strict 模式，配合 Pydantic |

### 2.2 前端工具鏈

| 工具 | 角色 | 整合方式 |
|------|------|---------|
| **Vitest** | 單元測試框架 | 與 Vite 共用設定，速度快 |
| **Vue Test Utils** | Vue 元件掛載 | `mount()` / `shallowMount()` 配合 Pinia store |
| **Testing Library** | 使用者導向斷言 | `getByRole`、`getByLabelText`，避免測試實作細節 |
| **MSW** | API mock | 攔截 fetch/axios，提供假回應；同時用於開發 |
| **ESLint** | 程式風格 | airbnb + vue3 規則 |
| **TypeScript strict** | 型別檢查 | `tsconfig.json` 設 strict: true |

### 2.3 E2E 工具鏈

| 工具 | 角色 | 整合方式 |
|------|------|---------|
| **Playwright** | 跨瀏覽器 E2E | Chromium / WebKit / Firefox；支援 trace、screenshot、video |
| **Playwright Mobile Emulation** | PWA 測試 | iPhone 13、Pixel 5 模擬 |
| **BrowserStack** | 真機測試 | 上線前針對外勤 PWA 跑真機（iOS / Android） |

### 2.4 效能、安全與其他

| 工具 | 角色 | 整合方式 |
|------|------|---------|
| **k6** | 效能 / 負載 | 撰寫 JS 腳本，CI 上跑 Smoke 與基準 |
| **OWASP ZAP** | 動態安全掃描 | Pre-prod 階段 Active Scan；CI 上 Baseline Scan |
| **Bandit** | Python 靜態安全 | CI lint 階段執行 |
| **Snyk / npm audit** | 相依套件漏洞 | 每日排程 + PR 階段 |
| **Postman + Newman** | API 探索 / 回歸 | Collection 版控；Newman 在 CI 跑 |
| **Sentry** | 線上錯誤追蹤 | 前後端皆接；DSN 由環境變數注入 |
| **Prometheus + Grafana** | 監控與儀表板 | FastAPI 暴露 `/metrics`；告警走 Alertmanager |

---

## 3. 各模組測試重點

> **編號規則**：TC-{模組代碼}-{序號}，例如 TC-M1-001
> **優先級**：P0（必過）、P1（重要）、P2（次要）
> **對應**：USx-yy 對應規劃師 User Story；EP-zz 對應程式設計師 API 端點

完整 90+ 條測試案例（M1 認證、M2 客戶、M3 業務、M4 工單、M5 派工含併發、M6 SLA、M7 PWA、M8 報表、M9 設定、M10 LINE）詳見實際執行階段的測試案例庫，本文件已記載核心測試重點與對應規則，便於後續細化。

### 重點測試案例摘要

**M1 認證與權限**：登入成功/失敗、連續錯誤鎖定、忘記密碼、JWT 過期/偽造/換發、資料範圍越權、角色越權

**M2 客戶管理**：建立（含統編電話唯一性）、編輯、模糊查詢、軟刪除、業務只能看自己客戶（資料範圍）

**M3 業務**：訂單建立、清單分頁、業績統計準確（排除取消、跨月計算）

**M4 工單管理**：多渠道建單（電話/LINE/Email）、狀態流轉合法性與非法跳轉、附件大小與副檔名、客戶重複工單警示

**M5 派工（核心）**：手動指派、**併發搶單**（兩派工員同時指派只能成功一次）、改派、技術員過載警示、行事曆視圖、權限檢查

**M6 SLA**：一般計時、**跨日**、**暫停與恢復**、工作時間外不計時、違反通知、達成率報表

**M7 外勤 PWA**：安裝、**離線接單與回報**、**重連背景同步**（idempotency 去重）、HEIC 轉檔、簽名、GPS、權限拒絕

**M8 報表**：總覽、業績、SLA 達成、10 萬筆查詢效能（p95 < 2s）、Excel 匯出（背景任務）

**M9 系統設定**：字典 CRUD、編號規則變更（僅影響新單）、被引用刪除阻擋、權限

**M10 LINE 整合**：訊息建單、未綁定提示、進度查詢、帳號綁定（OTP）、**Webhook 簽章驗證**、貼圖/長訊息處理

---

## 4. 高優先級驗收條件範本（Given-When-Then）

### 4.1 客服建立工單

**AC-TICKET-01：一般工單**

```gherkin
Given 客服「小美」已登入
  且 客戶「王大明」資料已存在
  且 系統設定的工單分類包含「冷氣維修」
When 小美填寫工單表單：客戶=王大明、分類=冷氣維修、優先級=一般、描述=「室內機漏水」
  並送出
Then 系統應回傳 HTTP 201
  且 工單編號為 T20260514-XXXX 格式
  且 工單狀態為 new
  且 SLA 倒數計時依「一般」優先級設定（如 4 小時）開始
  且 操作紀錄 audit_log 寫入「小美建立工單」
```

**AC-TICKET-02：緊急工單**

```gherkin
Given 客服已登入；客戶資料存在
When 建立工單時優先級選「緊急」
Then 工單應立即推播給派工員（Email + LINE）
  且 SLA 倒數依「緊急」設定（如 1 小時）開始
  且 在派工儀表板上以紅色標示
```

**AC-TICKET-03：客戶已有未結案工單**

```gherkin
Given 客戶 A 已有 1 筆狀態為「處理中」的工單 T20260513-0001
When 客服再為客戶 A 建立新工單
Then 系統仍接受並回 201
  且 回應內容含警示欄位 warnings: [{ code: "EXISTING_OPEN_TICKET", related_ticket_id: "..." }]
  且 前端顯示確認對話框「客戶已有未結案工單，是否仍要建立？」
```

### 4.2 派工員手動指派（含併發核心場景）

**AC-DISPATCH-01：成功指派**

```gherkin
Given 派工員「老張」已登入；存在狀態為 new 的工單 T-001；技術員「小林」當日有空班
When 老張將 T-001 指派給小林
Then 回傳 200
  且 工單狀態變更為 assigned
  且 工單 assignee_id = 小林
  且 小林收到 LINE 通知
  且 SLA 計時不中斷
```

**AC-DISPATCH-02：併發指派（核心）**

```gherkin
Given 工單 T-001 為 new 狀態
  且 派工員老張與派工員老王同時打開派工頁面
When 老張指派給技術員 A
  並且 老王同時指派給技術員 B（兩個請求在 50ms 內到達）
Then 其中一個請求得到 200（先到達者）
  且 另一個請求得到 409 CONFLICT，error_code=TICKET_ALREADY_ASSIGNED
  且 DB 中該工單只有一筆有效指派紀錄
  且 後到的派工員收到提示「工單已被他人指派」
  且 不會發生重複通知技術員的狀況
```

**AC-DISPATCH-03：技術員今日已滿**

```gherkin
Given 技術員小林今日已有 8 筆工單（系統設定上限為 8）
When 派工員嘗試再指派一筆給小林
Then 回傳 400 或警示確認，error_code=TECHNICIAN_OVERLOADED
  且 派工員可選擇「強制指派」（需主管核可）或改派他人
```

**AC-DISPATCH-04：改派**

```gherkin
Given 工單 T-001 已指派給技術員 A 且狀態為 assigned
When 派工員改派給技術員 B
Then 回傳 200；工單 assignee_id = B
  且 技術員 A 收到「您已被改派」通知
  且 技術員 B 收到「新派工」通知
  且 audit_log 紀錄改派事件含原因
```

### 4.3 技術員回報完工

**AC-COMPLETE-01：成功完工**

```gherkin
Given 技術員小林已登入 PWA；工單 T-001 狀態為 in_progress
  且 小林已上傳完工照片（至少 1 張）與客戶簽名
When 小林點擊「完工回報」並填妥維修描述
Then 回傳 200；工單狀態變更為 completed
  且 SLA 計時停止並計算達成率
  且 客戶收到 LINE 完工通知
  且 GPS 座標被記錄
```

**AC-COMPLETE-02：缺少必要照片**

```gherkin
Given 工單規格要求至少 1 張完工照片
When 小林未上傳照片即點擊「完工回報」
Then 回傳 400，error_code=PHOTO_REQUIRED
  且 PWA 顯示提示「請至少上傳 1 張完工照片」
```

**AC-COMPLETE-03：非法狀態跳轉**

```gherkin
Given 工單 T-001 狀態為 new（尚未開始處理）
When 小林直接點「完工」
Then 回傳 400，error_code=ILLEGAL_TRANSITION
  且 提示應先「開始處理」（new → in_progress）再完工
```

**AC-COMPLETE-04：離線完工**

```gherkin
Given 小林裝置目前離線；之前已下載工單 T-001
When 小林在離線狀態填寫完工資料並送出
Then PWA 將資料暫存至 IndexedDB
  且 UI 顯示「待同步」徽章
  且 一旦網路恢復，背景同步自動上傳
  且 同步成功後徽章消失，工單狀態更新
  且 即使期間使用者重複送出，系統以 idempotency_key 去重
```

### 4.4 LINE Bot 接收客戶報修

**AC-LINE-01：成功建單**

```gherkin
Given 客戶王大明的 LINE userId 已與會員資料綁定
  且 LINE Channel webhook 已設定
When 王大明在 LINE 傳訊息「我家冷氣不冷了」
Then LINE Webhook 簽章驗證通過
  且 系統建立工單，channel=line、customer_id=王大明、description=該訊息
  且 LINE Bot 回覆「已為您建立工單，編號 T20260514-XXXX，將盡快派工」
  且 派工員收到新工單通知
```

**AC-LINE-02：無法識別客戶**

```gherkin
Given 訊息來自尚未綁定的 LINE userId
When 該 userId 傳訊息給 LINE Bot
Then 系統不建立工單
  且 Bot 回覆「您尚未綁定會員，請點擊以下連結綁定：[綁定連結]」
  且 系統記錄 unbound_line_events 供後續分析
```

**AC-LINE-03：Webhook 簽章驗證失敗**

```gherkin
Given 攻擊者偽造 LINE Webhook 請求
When 請求送達 /api/line/webhook
Then 簽章驗證失敗；回傳 401
  且 不處理任何邏輯
  且 寫入安全告警 log（Sentry）
```

### 4.5 SLA 計時

**AC-SLA-01：跨日工單**

```gherkin
Given 工單於 2026-05-14 23:00 建立、SLA=4 小時、工作時間設定 24 小時不限
When 時間到 2026-05-15 03:00
Then sla_remaining_minutes = 0
  且 計時跨日後仍正確（不會被日期切換重置）
```

**AC-SLA-02：暫停與恢復**

```gherkin
Given 工單於 10:00 建立、SLA=4 小時；11:00 因「等待客戶回覆」進入 paused 狀態
When 12:30（暫停 1.5 小時）恢復計時
Then 從 12:30 繼續計時
  且 sla_due_at 推遲 1.5 小時為 15:30
  且 工單 audit_log 含暫停與恢復事件
```

**AC-SLA-03：工作時間外不計時**

```gherkin
Given 系統設定工作時間 09:00-18:00
  且 工單於週五 17:00 建立、SLA=4 小時
When 計算 sla_due_at
Then sla_due_at = 下週一 12:00（跳過非工作時間，只計工作日內的 4 小時）
```

---

## 5. 效能測試計畫

### 5.1 場景與基準

| 場景代碼 | 場景說明 | 併發 | 持續時間 | 基準 |
|---------|---------|------|---------|------|
| PERF-01 | 登入 | 50 vu | 5 分鐘 | p95 < 300ms、error rate < 0.1% |
| PERF-02 | 工單清單分頁 | 50 vu | 5 分鐘 | p95 < 500ms |
| PERF-03 | **工單建立（含 LINE 渠道）** | 100 vu | 10 分鐘 | p95 < 500ms、TPS ≥ 20 |
| PERF-04 | **派工高峰**（指派 + 改派） | 30 vu | 5 分鐘 | p95 < 800ms；無 5xx |
| PERF-05 | **報表查詢（10 萬筆工單）** | 10 vu | 5 分鐘 | p95 < 2s |
| PERF-06 | 報表匯出 Excel（10 萬筆） | 5 vu | 單次 | 完成時間 < 60s（背景任務） |
| PERF-07 | **LINE Webhook 洪峰** | 200 TPS | 3 分鐘 | p95 < 200ms、無丟單 |
| PERF-08 | PWA 同步（離線轉上線） | 20 vu | - | 每位 5 筆，總同步時間 < 30s |

### 5.2 k6 腳本架構（Outline）

```javascript
// k6-outline.js（虛擬碼）
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    create_ticket: {
      executor: 'ramping-vus',
      stages: [
        { duration: '1m', target: 20 },
        { duration: '8m', target: 100 },
        { duration: '1m', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};
```

### 5.3 重點壓測情境

- **派工高峰**：早上 9:00 大量新工單湧入 + 派工員同時操作，驗證併發搶單鎖機制
- **報表匯出**：月底主管同時匯出多份報表，確保走背景任務不阻塞
- **LINE Webhook 洪峰**：促銷後客戶大量報修，Webhook 端點響應 < 200ms（LINE 要求）

---

## 6. 安全測試清單

### 6.1 OWASP Top 10 對應測試

| 風險 | 測試重點 | 工具 |
|------|---------|------|
| A01 權限失效 | 所有 `/api/admin/*` 對非管理員回 403；資料範圍越權 | 手動 + Postman |
| A02 加密失效 | HTTPS、TLS 1.2+；bcrypt cost ≥ 12 | sslyze |
| A03 注入 | ORM 參數化、輸入驗證 | ZAP Active Scan、sqlmap |
| A04 不安全設計 | 負數金額、改派至自己等業務邏輯漏洞 | 手動 |
| A05 安全組態錯誤 | DEBUG=False、CORS 白名單 | ZAP |
| A06 過時元件 | Snyk + npm audit + pip-audit | CI |
| A07 認證失效 | 暴力破解、Session 固定、CSRF | Burp |
| A08 完整性失效 | CI 簽章、SBOM | cosign |
| A09 紀錄監控失效 | 越權與失敗登入寫入 audit_log；Sentry 告警 | 手動 |
| A10 SSRF | 圖片 URL 不接受雲端 metadata 端點 | 手動 |

### 6.2 權限矩陣

| 角色 / 模組 | M1 IAM | M2 CRM | M3 業務 | M4 工單 | M5 派工 | M6 SLA | M7 PWA | M8 報表 | M9 設定 | M10 LINE |
|------------|--------|--------|---------|---------|---------|--------|--------|---------|---------|---------|
| **系統管理員** | CRUD | CRUD（全部） | CRUD（全部） | CRUD（全部） | CRUD | CRUD | R | R（全部） | CRUD | CRUD |
| **主管** | R（轄下） | R（轄下） | R（轄下） | R（轄下） | R | R | - | R（轄下） | R | R |
| **業務員** | R（自己） | CRUD（自己客戶） | CRUD（自己訂單） | CR（自己客戶） | - | R（自己） | - | R（自己） | - | - |
| **客服** | R（自己） | R | - | CRU（全部） | R | R | - | R（基本） | - | R |
| **派工員** | R（自己） | R | - | RU | **CRUD** | R | - | R（派工相關） | - | R |
| **技術員（外勤）** | R（自己） | R（指派工單客戶） | - | RU（自己工單） | R（自己） | R（自己） | **CRUD（PWA）** | - | - | - |
| **唯讀帳號（稽核）** | R | R | R | R | R | R | - | R | R | R |

> 「-」表示無權限；測試時應對所有 `-` 格驗證回應 403。

### 6.3 JWT 測試清單

- 偽造 token（無效簽章）→ 401
- 改 payload role=admin 後重發 → 401
- alg=none 攻擊 → 401（伺服器拒絕 none）
- access_token 過期 → 401，提示換 refresh
- refresh_token 重複使用（rotation）→ 第二次失敗、強制重新登入
- refresh_token 被竊取 → 用前一個 refresh 換時偵測到並撤銷整條鏈

### 6.4 敏感資料保護

- **PII 加密**：身份證、銀行帳號於 DB 採用 AES-256 加密儲存
- **遮罩**：API 回應預設遮罩電話末 3 碼；僅特定角色可看完整
- **Log 過濾**：日誌中不可出現密碼、token、信用卡號
- **Backup 加密**：DB 備份加密儲存於 S3 / GCS；金鑰用 KMS
- **匯出檔加密**：報表 Excel 含 PII 時加密下載連結（一次性、24h 失效）

---

## 7. CI/CD 測試管線設計

### 7.1 完整流程

```
[Developer] → push → [PR] → [develop] → [Dev Env] → [main] → [Staging] → [Prod] → [Monitor]
                       ↓        ↓           ↓            ↓         ↓          ↓        ↓
                   [Stage1]  [Stage2]   [Stage3]     [Stage4]  [Stage5]  [Stage6] [Stage7]
```

### 7.2 各階段測試項目

#### Stage 1：PR 提交（< 10 分鐘）

| 測試項目 | 工具 | 通過標準 |
|---------|------|---------|
| 後端 Lint | ruff、black | 0 error |
| 後端型別 | mypy --strict | 0 error |
| 前端 Lint | ESLint、prettier | 0 error |
| 前端型別 | tsc --noEmit | 0 error |
| 後端單元 | pytest -m unit | 100% 通過、覆蓋率 ≥ 80% |
| 前端單元 | vitest | 100% 通過、覆蓋率 ≥ 70% |
| 後端整合 | pytest -m integration（Testcontainers） | 100% 通過 |
| 安全掃描（靜態） | Bandit、Snyk、npm audit | 無 High / Critical |
| Secret 掃描 | gitleaks | 0 命中 |

> **不通過則 PR 阻擋合併**

#### Stage 2：Merge to develop（< 15 分鐘）

- Docker build → 部署 Dev → Smoke E2E（10 個 P0）→ API 回歸（Newman）

#### Stage 3：Dev 環境驗證

- QA 手動驗證新功能；ZAP Baseline Scan

#### Stage 4：Merge to main → Staging（< 60 分鐘）

- 部署 Staging → 完整 E2E（≥ 98% 通過）→ 效能基準 → ZAP Active Scan → 資料遷移驗證 → UAT 觸發

#### Stage 5：UAT 完成 → Production 部署

- 藍綠或金絲雀（10% → 50% → 100%）；部署前自動備份 DB

#### Stage 6：Production Smoke（部署後 30 分鐘內）

- 10 個案例（read-only）；健康端點；關鍵 API p95；LINE Webhook ping

#### Stage 7：監控告警（持續）

- Sentry：錯誤率 > 1% → PagerDuty
- Prometheus：p95 > 1s 持續 5 分鐘 → Slack
- 業務告警：派工成功率 < 95% → 主管

---

## 8. 測試資料策略

### 8.1 Seed Data

| 類別 | 內容 | 數量 |
|------|------|------|
| 角色 | admin / manager / sales / cs / dispatcher / technician / auditor | 7 |
| 預設管理員 | admin@jx.local | 1 |
| 字典 | 工單狀態、優先級、地區、產品分類、SLA 設定 | ~50 項 |
| 系統設定 | 編號規則、工作時間、SLA 預設值 | ~20 項 |

### 8.2 Factory（動態產生）

```python
class CustomerFactory(Factory):
    class Meta: model = Customer
    name = Faker('company', locale='zh_TW')
    tax_id = Sequence(lambda n: f"{10000000+n:08d}")
    phone = Faker('phone_number', locale='zh_TW')

class TicketFactory(Factory):
    class Meta: model = Ticket
    customer = SubFactory(CustomerFactory)
    status = 'new'
    priority = 'normal'
    channel = 'phone'
    description = Faker('text', max_nb_chars=200, locale='zh_TW')
```

### 8.3 三層環境資料量

| 環境 | 客戶 | 工單 | 技術員 | 訂單 | 備註 |
|------|------|------|--------|------|------|
| **Dev** | 100 | 1,000 | 10 | 200 | 快速、可重置 |
| **Staging** | 5,000 | 100,000 | 100 | 20,000 | 模擬生產規模、效能與 UAT |
| **Pre-Prod** | 真實脫敏 | 真實脫敏 | 真實 | 真實脫敏 | 發版前最終驗證 |

### 8.4 脫敏規則

| 欄位 | 規則 | 範例 |
|------|------|------|
| 姓名 | 隨機產生（保留姓氏前 1 字） | 王大明 → 王XX |
| 電話 | 後 4 碼置換為 0000 | 0912-345-678 → 0912-345-0000 |
| 身份證字號 | 全置換為 A123456789 系列 | 用 Faker zh_TW |
| Email | 域名統一改 @example.com；前綴 hash | a***@example.com |
| 地址 | 保留縣市區、詳細地址置換 | 台北市信義區 + Faker |
| LINE userId | 全部 hash（保留長度） | U + sha256 前 32 碼 |
| 統一編號 | 改成測試專用區段 8 開頭 | 80000001 起 |

> 脫敏腳本獨立於應用，由 SRE/DBA 在資料複製階段執行；產出檔需經 PO 抽樣核可。

---

## 9. UAT 計畫

### 9.1 UAT 階段安排

| 階段 | 名稱 | 期程 | 參與者 | 內容 |
|------|------|------|--------|------|
| UAT-1 | **功能驗收** | 3 個工作日 | 各模組業務負責人 | 逐個 User Story 對照 AC 驗收 |
| UAT-2 | **角色驗收** | 2 個工作日 | 業務、客服、派工員、技術員代表 | 各角色完整一天工作流程模擬 |
| UAT-3 | **端對端流程** | 2 個工作日 | 全體 + PO | 從 LINE 報修 → 建單 → 派工 → 完工 → 計費 |

### 9.2 簽收標準

- 全部 P0 功能：100% 通過
- P1 功能：≥ 95% 通過；剩餘須有 Workaround
- 效能：符合 §5.1 基準
- 安全：無 High / Critical 漏洞
- PO 與業務代表簽署 UAT 驗收書

### 9.3 Smoke Test 清單（上線後 30 分鐘內必跑）

| 編號 | 案例 | 預期 |
|------|------|------|
| SMOKE-01 | 管理員登入 | 200、進入後台 |
| SMOKE-02 | 業務員登入 | 200、看到自己客戶 |
| SMOKE-03 | 客戶清單分頁載入 | < 1s |
| SMOKE-04 | 建立 1 筆客戶 | 201 |
| SMOKE-05 | 建立 1 筆工單 | 201、編號正確 |
| SMOKE-06 | 派工員指派工單 | 200 |
| SMOKE-07 | 技術員 PWA 登入並看到工單 | 成功 |
| SMOKE-08 | LINE Webhook 健康檢查 | 200 |
| SMOKE-09 | 報表開啟 | 數字載入 |
| SMOKE-10 | Sentry 收到測試錯誤 | 在 Dashboard 可見 |

> 任一失敗 → 啟動回滾 SOP

---

## 10. 缺陷管理流程

### 10.1 缺陷生命週期

```
[New] → [Triaged] → [In Progress] → [Fixed] → [Verified] → [Closed]
                       ↑                            ↓
                       └────────  [Reopened]  ─────┘
```

### 10.2 優先級分級與 SLA

| 優先級 | 定義 | 修復 SLA | 例 |
|--------|------|---------|-----|
| **P0（緊急）** | 阻擋核心流程、資料遺失、安全漏洞、生產停機 | **立即（< 4 小時）** | 無法登入、派工失敗、SQL Injection |
| **P1（高）** | 主要功能異常但有 Workaround | **24 小時內** | 報表數字錯、LINE 通知漏發 |
| **P2（中）** | 次要功能或體驗問題 | **3 工作日內** | 篩選器顯示異常、提示文字錯字 |
| **P3（低）** | 美觀、文案、低使用功能 | **下個版本內** | UI 顏色微調 |

### 10.3 缺陷回報模板

```markdown
## [BUG-XXX] 標題

### 環境
- 環境：Dev / Staging / Production
- 版本：v1.2.3 / commit SHA
- 瀏覽器 / 裝置：Chrome 124 / iPhone 13 Safari
- 角色：派工員 / 業務員

### 重現步驟
1. 登入後進入「派工」頁
2. 選擇工單 T20260514-0001
3. 點擊「指派」按鈕

### 預期結果
工單狀態變更為「已指派」，技術員收到通知。

### 實際結果
頁面顯示 500 錯誤，工單狀態仍為「new」。

### 附件
- 螢幕截圖 / 錄影
- 後端 log（trace_id：abc-123）
- Sentry 連結

### 嚴重度（Severity）
[ ] Blocker [ ] Critical [ ] Major [ ] Minor [ ] Trivial

### 優先級（Priority）
[ ] P0 [ ] P1 [ ] P2 [ ] P3

### 對應
- User Story：US5-01
- API 端點：POST /api/dispatch/{ticket_id}/assign
- 測試案例：TC-M5-001
```

---

## 11. 上線檢核表（Release Checklist）

> 上線前由 RM 召集 QA / Dev / SRE / PO 共同確認；每項皆需勾選並紀錄負責人 + 時間。

### 11.1 程式（Code）
- [ ] **CODE-01** main 分支與本次 release tag 一致
- [ ] **CODE-02** 所有 PR 已通過 Code Review
- [ ] **CODE-03** 所有 CI 流程綠燈
- [ ] **CODE-04** 覆蓋率達標（後端 ≥ 80%、前端 ≥ 70%）
- [ ] **CODE-05** 無遺留 P0 / P1 缺陷

### 11.2 資料庫（Database）
- [ ] **DB-01** Alembic migration 已測試（up / down）
- [ ] **DB-02** Staging 已執行同份 migration 並驗證資料一致
- [ ] **DB-03** Production DB 完整備份（並驗證可還原）
- [ ] **DB-04** 預估資料變動量（是否需要 maintenance window）

### 11.3 設定（Configuration）
- [ ] **CFG-01** 環境變數已在 Production 設定
- [ ] **CFG-02** Secret 透過 Secret Manager，非明文
- [ ] **CFG-03** Feature Flag 預設值正確
- [ ] **CFG-04** CORS 白名單只含正式網域
- [ ] **CFG-05** DEBUG = False

### 11.4 監控（Monitoring）
- [ ] **MON-01** Sentry DSN 已設定且收到測試錯誤
- [ ] **MON-02** Prometheus 抓取 `/metrics` 正常
- [ ] **MON-03** Grafana 儀表板可看到 RPS、p95、錯誤率
- [ ] **MON-04** 關鍵告警規則已設定
- [ ] **MON-05** Log 集中可查 trace_id

### 11.5 回滾（Rollback）
- [ ] **RB-01** 上一版 Docker image 仍在 Registry 可用
- [ ] **RB-02** 回滾 SOP 已撰寫並演練
- [ ] **RB-03** Migration 提供 down 腳本
- [ ] **RB-04** 藍綠或金絲雀切換腳本已就緒

### 11.6 文件（Documentation）
- [ ] **DOC-01** Release Notes 撰寫完成
- [ ] **DOC-02** API 文件已更新並同步至 Swagger UI
- [ ] **DOC-03** 使用者操作手冊已更新
- [ ] **DOC-04** Runbook 已更新

### 11.7 通知（Notification）
- [ ] **NOT-01** 上線時間已通知所有使用者
- [ ] **NOT-02** Maintenance Window 已公告
- [ ] **NOT-03** Support 團隊已知本次變更
- [ ] **NOT-04** 上線後通知流程已準備

### 11.8 整合（Integration）
- [ ] **INT-01** LINE Channel webhook URL 指向新環境且驗證通過
- [ ] **INT-02** Email 寄送測試通過
- [ ] **INT-03** 物件儲存權限與 CORS 設定正確
- [ ] **INT-04** 排程任務已部署且檢查 healthcheck

### 11.9 上線後（Post-Release，T+30 分鐘）
- [ ] **POST-01** Production Smoke 全綠（§9.3）
- [ ] **POST-02** 錯誤率 < 0.5%
- [ ] **POST-03** p95 響應時間達基準
- [ ] **POST-04** 監控儀表板正常
- [ ] **POST-05** PO 簽署上線驗收

---

## 附錄 A：測試編號對照速查

| 模組代碼 | 模組名稱 | User Story 範圍 | API 端點前綴 |
|---------|---------|----------------|------------|
| M1 | 認證與權限 | US1-01 ~ US1-04 | /api/auth/* |
| M2 | 客戶管理 | US2-01 ~ US2-04 | /api/customers/* |
| M3 | 業務 | US3-01 ~ US3-03 | /api/orders/* |
| M4 | 工單管理 | US4-01 ~ US4-06 | /api/tickets/* |
| M5 | 派工 | US5-01 ~ US5-04 | /api/dispatch/* |
| M6 | SLA | US6-01 ~ US6-04 | /api/sla/* |
| M7 | 外勤 PWA | US7-01 ~ US7-06 | /api/field/*、PWA |
| M8 | 報表 | US8-01 ~ US8-05 | /api/reports/* |
| M9 | 系統設定 | US9-01 ~ US9-02 | /api/settings/* |
| M10 | LINE 整合 | US10-01 ~ US10-04 | /api/line/* |

## 附錄 B：相關文件連結

- 規劃師：[02_MVP詳細功能規格.md](./02_MVP詳細功能規格.md)
- 程式設計師：[03_MVP技術設計.md](./03_MVP技術設計.md)
- 彙整索引：[01_MVP規格總覽.md](./01_MVP規格總覽.md)

---

**文件結束**
*本測試計畫為 MVP 階段基準版本，正式發版前需依實際進度修訂。*
