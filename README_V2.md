# 新創分析研究平台 v2.0

> **架構重構**: 從微服務架構遷移到 Next.js 14 + Supabase 單體架構，簡化部署與維護。

## 🎯 核心功能

- **智能公司搜尋**: 搜尋 YC 和其他加速器新創公司（支持四態 UI：loading/empty/error/success）
- **5W1H分析框架**: What/Why/How/Who 結構化問題分析
- **AI調研引擎**: 整合 OpenAI/Anthropic 智能調研（目前使用 mock 資料）
- **白板式界面**: 可拖拽卡片系統，支持 CRUD 操作

## 🏗️ 技術架構

### 當前架構（v2.0）
```
apps/web/                    # Next.js 14 單一應用
├── app/
│   ├── (routes)/
│   │   ├── companies/      # 公司搜尋頁面
│   │   └── boards/[id]/    # 白板頁面
│   ├── api/
│   │   ├── companies/search/    # 搜尋 API
│   │   ├── boards/[id]/         # 白板 CRUD
│   │   └── research/ask/        # AI 調研
│   ├── layout.tsx
│   └── page.tsx
├── components/             # 可復用元件
├── lib/
│   ├── db.ts              # Supabase 連線
│   └── normalizers.ts     # snake_case ↔ camelCase
└── types/                 # TypeScript 型別定義
```

### 舊架構（v1.0 - 已停用）
- `backend/`: Express + TypeScript API 服務（保留但不啟動）
- `frontend/`: 獨立 React 前端（保留但不啟動）
- `docker-compose.yml`: Docker 配置（標記為 legacy）

## 🚀 快速開始

### 先決條件
- Node.js 18+
- PostgreSQL 15+ 或 Supabase 帳號

### 1. 安裝依賴
```bash
npm run setup
# 或
cd apps/web && npm install
```

### 2. 配置環境變數
```bash
cd apps/web
cp .env.local.example .env.local
```

編輯 `.env.local`：
```bash
# 方案 A: 使用 Supabase（推薦）
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# 方案 B: 直接連線 PostgreSQL（Neon, Railway 等）
DATABASE_URL=postgresql://user:password@localhost:5432/startup_research

# AI 服務（目前使用 mock，可選）
OPENAI_API_KEY=sk-your_openai_api_key
ANTHROPIC_API_KEY=sk-your_anthropic_api_key
```

### 3. 設置資料庫 Schema

**使用 Supabase**:
1. 登入 Supabase Dashboard
2. 在 SQL Editor 執行 `database/init.sql`
3. 執行 migrations: `database/migrations/*.ts`

**使用本地 PostgreSQL**:
```bash
createdb startup_research
psql startup_research < database/init.sql
```

### 4. 啟動開發伺服器
```bash
npm run dev
```

應用會在 http://localhost:3000 啟動

## ✅ 驗收測試

### 公司搜尋功能 (`/companies`)
- [ ] 頁面正常載入，顯示 loading skeleton
- [ ] Mock 資料顯示（Stripe, Airbnb, Dropbox）
- [ ] 搜尋框輸入 "stripe" 能篩選結果
- [ ] 空搜尋顯示 empty state
- [ ] 點擊「建立分析白板」跳轉到 `/boards/new?companyId=xxx`

### 白板功能 (`/boards/demo`)
- [ ] 左側顯示 5W1H 問題面板
- [ ] 點擊問題觸發 AI 調研（2 秒後返回 mock 結果）
- [ ] 畫布上顯示問題卡片和回答卡片
- [ ] 卡片可拖拽移動位置
- [ ] 點擊「+ 新增筆記」建立新卡片
- [ ] 點擊卡片的 ✕ 刪除卡片

### API 端點測試
```bash
# 搜尋 API
curl http://localhost:3000/api/companies/search?query=stripe

# 白板 API
curl http://localhost:3000/api/boards/demo

# 調研 API
curl -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  -d '{"questionText":"核心產品是什麼？","category":"what","companyId":"1"}'
```

## 📦 專案結構說明

### 型別定義 (`types/`)
- `company.ts`: 公司資料型別（camelCase）
- `card.ts`: 卡片型別（CompanyCard, QuestionCard, AnswerCard, NoteCard）
- `board.ts`: 白板型別

### 資料庫層 (`lib/`)
- `db.ts`: Supabase 客戶端初始化
- `normalizers.ts`: 將 DB 的 snake_case 轉為 TypeScript camelCase

### API Routes (`app/api/`)
所有 API 都在 Next.js API routes，無需獨立後端：
- `/api/companies/search`: GET，支持 `?query=`, `?industry=`, `?limit=`, `?offset=`
- `/api/boards/[id]`: GET/PUT 白板資料
- `/api/boards/[id]/cards`: GET/POST/PATCH/DELETE 卡片 CRUD
- `/api/research/ask`: POST AI 調研請求

### 元件 (`components/`)
- `SearchBar.tsx`: 搜尋輸入框
- `CompanyList.tsx`: 公司卡片列表
- `Board.tsx`: 白板畫布（支持拖拽）
- `QuestionPanel.tsx`: 5W1H 問題面板

## 🔄 未來擴充計畫

### 短期（1-2 個月）
- [ ] **連接真實 DB**: 移除 mock 資料，連接 Supabase/Neon
- [ ] **向量檢索**: 使用 pgvector 或 Pinecone 進行語意搜尋
- [ ] **真實 AI 調研**: 整合 OpenAI GPT-4 和 Anthropic Claude
- [ ] **使用者認證**: Next-Auth 或 Supabase Auth
- [ ] **白板協作**: 使用 Liveblocks 或 Partykit

### 中期（3-6 個月）
- [ ] **進階白板**: 整合 tldraw 或 React Flow
- [ ] **資料匯出**: 支持 PDF/Markdown 匯出
- [ ] **公司關聯圖**: 視覺化競爭關係和融資網路
- [ ] **自動化爬蟲**: 獨立 worker 服務（Puppeteer + webhook）

### 長期（6-12 個月）
- [ ] **多租戶 SaaS**: 團隊協作與權限管理
- [ ] **API 開放平台**: 提供 REST API 給第三方
- [ ] **移動端 App**: React Native 或 PWA

## 🛠️ 開發指南

### 本地開發
```bash
npm run dev          # 啟動開發伺服器
npm run build        # 建置生產版本
npm run type-check   # 型別檢查
npm run lint         # ESLint 檢查
```

### 資料庫遷移
```bash
# 如果使用 Knex migrations（需要時）
cd apps/web
npx knex migrate:latest --knexfile ../../database/knexfile.ts
```

### 新增 API Route
1. 在 `app/api/` 建立 `route.ts`
2. Export `GET`, `POST`, `PUT`, `DELETE` 等 handler
3. 使用 `normalizers.ts` 轉換 DB 資料
4. 在 `types/` 定義型別

### 新增頁面
1. 在 `app/` 建立 `page.tsx`
2. 使用 `'use client'` 如果需要 client 狀態
3. 從 `components/` 引入可復用元件

## 🚢 部署

### Vercel（推薦）
```bash
# 安裝 Vercel CLI
npm i -g vercel

# 部署
cd apps/web
vercel
```

環境變數設定：
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`

### 自架（Docker）
```bash
# 建置映像
cd apps/web
docker build -t startup-research:latest .

# 啟動容器
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL=xxx \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx \
  startup-research:latest
```

## 📝 從 v1.0 遷移

如果你需要啟動舊版架構：

```bash
# 啟動舊後端
npm run _legacy:dev:backend

# 啟動舊前端
npm run _legacy:dev:frontend

# 使用 Docker
npm run _legacy:docker:up
```

但建議使用新架構（v2.0），更簡單且易於維護。

## 🤝 貢獻指南

1. Fork 專案
2. 建立功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'feat: 新增某功能'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 開啟 Pull Request

## 📄 授權

MIT License

## 🆘 常見問題

**Q: 為什麼要從微服務改為單體架構？**
A: 對於 MVP 階段，單體架構更容易開發和部署。Next.js API routes 足以處理當前需求，未來需要時再拆分。

**Q: 如何切換到真實 AI 調研？**
A: 在 `/api/research/ask/route.ts` 中取消註解 OpenAI/Anthropic 代碼，移除 mock 回應。

**Q: 白板資料存在哪裡？**
A: 目前使用記憶體 Map（重啟會遺失）。連接 DB 後會持久化到 `cards` 和 `boards` 表。

**Q: 如何新增更多搜尋過濾器？**
A: 修改 `/api/companies/search/route.ts`，新增 searchParams 參數，並在 Supabase query 中加入過濾條件。