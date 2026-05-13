# 系統架構 (Architecture)

> 一頁式系統架構，供新進開發者快速理解整體拓樸。詳細技術細節請參閱 [03_MVP技術設計.md](../03_MVP技術設計.md)。

---

## 高階架構圖

```mermaid
flowchart LR
    subgraph Clients["客戶端"]
        Browser["Web 瀏覽器<br/>(業務 / 客服 / 主管)"]
        LINE["LINE App<br/>(技師 / 客戶)"]
    end

    subgraph CDN["CDN / Edge"]
        CloudFront["CloudFront"]
    end

    subgraph Frontend["前端"]
        Nginx["Nginx<br/>Vue 3 靜態檔"]
    end

    subgraph Backend["後端 (ECS Fargate / EKS)"]
        API["FastAPI<br/>(uvicorn)"]
        Worker["Celery Worker<br/>(非同步任務)"]
        Beat["Celery Beat<br/>(排程器)"]
    end

    subgraph DataLayer["資料層"]
        PG[("PostgreSQL 15<br/>(RDS)")]
        Redis[("Redis 7<br/>(ElastiCache)<br/>broker + cache")]
    end

    subgraph AWS["AWS 整合服務"]
        S3[("S3<br/>檔案上傳")]
        SES["SES<br/>Email 通知"]
        CW["CloudWatch<br/>Logs + Metrics"]
        SM["Secrets Manager"]
    end

    subgraph External["外部"]
        LineAPI["LINE Messaging API"]
        Sentry["Sentry<br/>錯誤監控"]
    end

    Browser -->|HTTPS| CloudFront
    CloudFront -->|靜態資源| Nginx
    CloudFront -->|/api/*| API
    LINE -->|Webhook| API
    Nginx -->|/api/*| API

    API -->|SQL| PG
    API -->|cache / pubsub| Redis
    API -->|enqueue| Redis
    API -->|presigned URL| S3
    API -->|send| SES
    API -->|push message| LineAPI
    API -->|secret 讀取| SM

    Beat -->|schedule| Redis
    Worker -->|consume| Redis
    Worker -->|SQL| PG
    Worker -->|send| SES
    Worker -->|push message| LineAPI
    Worker -->|upload| S3

    API -.->|logs / metrics| CW
    Worker -.->|logs / metrics| CW
    API -.->|errors| Sentry
    Worker -.->|errors| Sentry
```

---

## 模組職責

| 模組 | 技術 | 職責 |
| --- | --- | --- |
| **Frontend** | Vue 3 + Vite + Pinia | SPA，呼叫 REST API、LIFF 整合 |
| **Nginx** | Nginx Alpine | 出版 Vue build 產物、gzip、static cache |
| **API** | FastAPI + SQLAlchemy 2 | 同步 HTTP/REST、LINE Webhook 接收、認證、商業邏輯 |
| **Celery Worker** | Celery + Redis broker | 非同步任務：寄信、推播、產報表、檔案處理 |
| **Celery Beat** | Celery beat | 排程任務：每日報表、清理過期 token、提醒通知 |
| **PostgreSQL** | RDS (Postgres 15) | 主資料庫（OLTP） |
| **Redis** | ElastiCache (Redis 7) | Celery broker、API cache、Rate limit 計數、Session |
| **S3** | AWS S3 | 使用者上傳檔案、報表產物、靜態資源備份 |
| **SES** | AWS SES | 系統 Email 通知（工單派發、密碼重設等） |
| **LINE Messaging API** | LINE Platform | Push / Reply 給技師與客戶 |
| **Sentry** | Sentry SaaS | 前後端錯誤追蹤、效能監控 |
| **CloudWatch** | AWS CloudWatch | 應用日誌、容器指標、告警 |
| **Secrets Manager** | AWS SM | JWT_SECRET、DB password、LINE tokens 等 |

---

## 資料流範例

### 工單派發

```mermaid
sequenceDiagram
    actor Manager as 主管
    participant FE as Frontend (Vue)
    participant API as FastAPI
    participant DB as Postgres
    participant Q as Redis (broker)
    participant W as Celery Worker
    participant LINE as LINE API
    actor Tech as 技師

    Manager->>FE: 按下「指派技師」
    FE->>API: POST /api/v1/orders/{id}/assign
    API->>DB: UPDATE order SET assignee_id=...
    API->>DB: INSERT assignment_history
    API->>Q: enqueue notify_assignment(order_id)
    API-->>FE: 200 OK
    FE-->>Manager: 顯示「已派發」

    W->>Q: dequeue notify_assignment
    W->>DB: SELECT order + technician
    W->>LINE: push message
    LINE-->>Tech: 收到工單通知
```

---

## 部署拓樸（AWS）

- **VPC**：兩個 AZ、public subnet（ALB）+ private subnet（ECS / RDS / ElastiCache）
- **入口**：CloudFront → ALB → ECS Service（API / Worker / Scheduler 三個 service）
- **資料庫**：RDS Postgres 15，Multi-AZ，每日自動備份
- **快取**：ElastiCache Redis 7，主從 + automatic failover
- **檔案**：S3 bucket（檔案上傳）、CloudFront OAC
- **機密**：Secrets Manager（自動 rotation）
- **IAM**：每個 ECS Task 各自的 Task Role，最小權限

---

## 可觀測性

| 面向 | 工具 | 內容 |
| --- | --- | --- |
| 日誌 | CloudWatch Logs | 結構化 JSON，含 request_id |
| 指標 | CloudWatch Metrics | API latency、Celery queue length、DB conn 等 |
| 錯誤 | Sentry | 例外、performance trace |
| 告警 | CloudWatch Alarms → SNS → Slack / Email | 高錯誤率、佇列堆積、CPU/Memory 超標 |

---

## 安全要點

- 所有對外流量 TLS 1.2+
- JWT 短效（30 分鐘）+ Refresh Token（7 天）
- API rate limit（Redis 計數 / IP + user）
- LINE Webhook 簽章驗證（X-Line-Signature）
- CORS allowlist 由環境變數控管
- 機密一律走 Secrets Manager，禁止寫入 image 或 git

---

詳細實作請見 [03_MVP技術設計.md](../03_MVP技術設計.md)。
