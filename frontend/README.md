# 業務管理及客服派工系統 - 前端

採用 Vue 3 + TypeScript + Vite 建構，支援 PWA。

## 快速開始

```bash
# 1. 安裝依賴
npm install

# 2. 複製環境變數設定檔
cp .env.example .env

# 3. 啟動開發伺服器（預設 http://localhost:5173）
npm run dev

# 4. 建置正式版
npm run build

# 5. 預覽建置結果
npm run preview
```

開發前請確認後端服務（預設 `http://localhost:8000`）已啟動，並於 `.env` 中正確設定 `VITE_API_BASE_URL`。

## 常用指令

| 指令 | 說明 |
| --- | --- |
| `npm run dev` | 啟動 Vite 開發伺服器（HMR） |
| `npm run build` | 型別檢查並建置正式版到 `dist/` |
| `npm run preview` | 預覽 `dist/` 內容 |
| `npm run test` | 執行 Vitest 單元測試（單次） |
| `npm run test:watch` | 監看模式執行測試 |
| `npm run test:ui` | 啟動 Vitest UI 介面 |
| `npm run test:coverage` | 產生測試覆蓋率報告 |
| `npm run lint` | ESLint 檢查並自動修正 |
| `npm run format` | Prettier 格式化 |
| `npm run type-check` | TypeScript 型別檢查（不輸出） |

## 資料夾結構

```
frontend/
├── public/                 # 公開靜態資源（favicon、robots.txt、PWA icons）
├── src/
│   ├── api/                # API 呼叫層（axios client、各模組 API）
│   ├── assets/             # 樣式、圖片等資源
│   ├── components/         # 全域共用元件（AppHeader、AppSidebar）
│   ├── composables/        # 組合式函式（useAuth 等）
│   ├── layouts/            # 版型（MainLayout）
│   ├── router/             # Vue Router 設定與路由守衛
│   ├── stores/             # Pinia stores
│   ├── types/              # TypeScript 型別宣告
│   ├── utils/              # 工具函式（storage、datetime）
│   ├── views/              # 頁面層級元件
│   ├── App.vue             # 根元件
│   ├── main.ts             # 進入點
│   └── env.d.ts            # Vite 環境變數型別
├── tests/                  # 單元測試
├── Dockerfile              # 多階段建置（Node build + Nginx serve）
├── nginx.conf              # 生產環境 Nginx 設定（SPA history mode）
├── vite.config.ts          # Vite 與 PWA 設定
├── tsconfig.json           # TypeScript 設定（strict 模式）
└── package.json
```

## PWA 注意事項

> PWA 由 `vite-plugin-pwa` 提供，於正式建置後生效（開發模式預設關閉）。

需要替換的 placeholder 檔案：

| 檔案 | 用途 | 規格 |
| --- | --- | --- |
| `public/favicon.ico` | 瀏覽器頁籤圖示 | 32x32 或 multi-size .ico |
| `public/pwa-192x192.png` | PWA 安裝圖示（小） | 192x192 PNG |
| `public/pwa-512x512.png` | PWA 安裝圖示（大、含 maskable） | 512x512 PNG |
| `public/apple-touch-icon.png` | iOS 主畫面圖示（選用） | 180x180 PNG |

manifest 的 `name`、`theme_color`、`background_color` 已預設為「業務管理及客服派工系統」與 Element Plus 主題色 `#409EFF`，如需調整請修改 `vite.config.ts` 中的 `VitePWA` 設定。

正式上線前請執行 `npm run build` 並透過 HTTPS 部署，PWA 安裝才能於行動裝置正確顯示。

## 模組規劃

M1~M10 各業務模組的目錄將陸續加入 `src/views/`、`src/api/`、`src/stores/` 下，本骨架僅建立基礎架構（登入、Dashboard 雛形、共用工具）。
