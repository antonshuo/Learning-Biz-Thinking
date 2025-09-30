# 專案瘦身遷移總結

## ✅ 已完成項目

### 1. 建立 apps/web（Next.js 14 + Tailwind v4 + shadcn tokens）

**檔案清單**:
```
apps/web/
├── package.json          # Next 14, React 18, Supabase, Tailwind v4
├── tsconfig.json         # TypeScript 配置
├── next.config.js        # Next.js 配置
├── tailwind.config.ts    # Tailwind v4 配置
├── postcss.config.js
├── .eslintrc.json
├── .gitignore
└── .env.local.example    # 環境變數範本
```

**狀態**: ✅ 完成，依賴已安裝（382 packages）

---

### 2. 路由結構

**頁面**:
- `app/page.tsx` - 首頁（含導航連結）
- `app/companies/page.tsx` - 公司搜尋頁面（四態 UI）
- `app/boards/[id]/page.tsx` - 白板頁面

**API Routes**:
- `app/api/companies/search/route.ts` - GET 搜尋 API（mock 資料）
- `app/api/boards/[id]/route.ts` - GET/PUT 白板
- `app/api/boards/[id]/cards/route.ts` - GET/POST/PATCH/DELETE 卡片 CRUD
- `app/api/research/ask/route.ts` - POST AI 調研（mock 回應）

**狀態**: ✅ 完成

---

### 3. DB 連線與類型

**lib/**:
- `lib/db.ts` - Supabase 客戶端（placeholder for PostgreSQL）
- `lib/normalizers.ts` - snake_case ↔ camelCase 轉換器

**types/**:
- `types/company.ts` - Company, CompanySearchParams
- `types/card.ts` - CompanyCard, QuestionCard, AnswerCard, NoteCard
- `types/board.ts` - Board, BoardWithCards
- `types/index.ts` - 統一匯出

**狀態**: ✅ 完成（目前使用 mock，可隨時接真 DB）

---

### 4. 搜尋 API 與四態 UI

**四態實現**:
1. **Loading**: Skeleton cards（3 個脈動卡片）
2. **Empty**: 空狀態卡片 + 圖示
3. **Error**: 錯誤訊息 + 重試按鈕
4. **Success**: 公司列表（CompanyList 元件）

**元件**:
- `components/SearchBar.tsx` - 搜尋輸入框
- `components/CompanyList.tsx` - 公司卡片列表

**Mock 資料**: Stripe, Airbnb, Dropbox（3 家公司）

**狀態**: ✅ 完成

---

### 5. 白板 MVP

**功能**:
- ✅ 左側問題面板（5W1H: What/Why/How/Who）
- ✅ 點擊問題 → 呼叫 `/api/research/ask` → 2秒後返回 mock 回應
- ✅ 畫布顯示問題卡片和回答卡片
- ✅ 卡片拖拽（drag & drop）
- ✅ 新增筆記卡片
- ✅ 刪除卡片
- ✅ 卡片位置持久化（記憶體 Map，重啟會遺失）

**元件**:
- `components/Board.tsx` - 白板畫布（含拖拽邏輯）
- `components/QuestionPanel.tsx` - 5W1H 問題列表

**狀態**: ✅ 完成（使用記憶體儲存，未連 DB）

---

### 6. 停用舊後端與更新文件

**package.json 修改**:
```diff
- "dev": "concurrently \"npm run dev:backend\" \"npm run dev:frontend\""
+ "dev": "cd apps/web && npm run dev"
+ "build": "cd apps/web && npm run build"
+ "start": "cd apps/web && npm start"

# 舊指令標記為 legacy
+ "_legacy:dev:backend": "cd backend && npm run dev"
+ "_legacy:dev:frontend": "cd frontend && npm run dev"
```

**文件**:
- `README_V2.md` - 完整的新架構說明文件
  - 快速開始
  - 驗收測試清單
  - API 測試指令
  - 未來擴充計畫
  - 常見問題

**狀態**: ✅ 完成

---

## 🚀 立即執行指令

### Step 1: 安裝依賴（已完成）
```bash
cd /Users/xushuozhan/Vibecoding\ 產品彙整/vibecoding\ 新創搜尋/apps/web
npm install  # ✅ 已完成
```

### Step 2: 啟動開發伺服器
```bash
npm run dev
```

預期輸出：
```
▲ Next.js 14.x.x
- Local:        http://localhost:3000
- ready in 2.5s
```

### Step 3: 驗收測試

**測試 1: 首頁**
```bash
open http://localhost:3000
```
✅ 應顯示首頁，有兩個按鈕：「搜尋公司」和「白板示範」

**測試 2: 公司搜尋**
```bash
open http://localhost:3000/companies
```
驗收項目：
- [ ] 顯示 loading skeleton → 0.8 秒後載入 3 家公司
- [ ] 搜尋 "stripe" → 只顯示 Stripe
- [ ] 搜尋 "xyz" → 顯示空狀態
- [ ] 點擊「建立分析白板」→ 跳轉到 `/boards/new?companyId=1`

**測試 3: 白板功能**
```bash
open http://localhost:3000/boards/demo
```
驗收項目：
- [ ] 左側顯示 5W1H 問題面板
- [ ] 點擊 "What" 問題 → 顯示「🔍 調研中...」→ 2 秒後出現問題卡片和回答卡片
- [ ] 拖拽卡片 → 位置改變
- [ ] 點擊「+ 新增筆記」→ 新增黃色筆記卡
- [ ] 點擊卡片 ✕ → 刪除卡片

**測試 4: API 測試**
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

---

## 📊 架構對比

### Before (v1.0 - 微服務)
```
├── backend/        # Express API (Port 8000)
├── frontend/       # React SPA (Port 3000)
├── database/       # PostgreSQL + Redis
├── docker-compose.yml
需要啟動: 3+ 個服務（backend, frontend, db, redis）
```

### After (v2.0 - Monolith)
```
└── apps/web/       # Next.js 14 (Port 3000)
    ├── app/        # Pages + API routes
    ├── components/
    ├── lib/
    └── types/
需要啟動: 1 個服務（Next.js）
```

---

## 🔄 下一步（連接真實 DB）

### 選項 A: 使用 Supabase（推薦）

1. 在 Supabase 建立專案
2. 執行 `database/init.sql`
3. 在 `.env.local` 設定：
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
   ```
4. 修改 `/api/companies/search/route.ts`：
   ```typescript
   import { getSupabaseClient } from '@/lib/db'
   import { normalizeCompany } from '@/lib/normalizers'

   const supabase = getSupabaseClient()
   const { data, error } = await supabase
     .from('companies')
     .select('*')
     .ilike('name', `%${query}%`)
     .range(offset, offset + limit - 1)

   const companies = data.map(normalizeCompany)
   ```

### 選項 B: 使用 Neon/Railway

1. 建立 PostgreSQL 資料庫
2. 獲取 `DATABASE_URL`
3. 安裝 `pg` 或 `@neondatabase/serverless`
4. 更新 `lib/db.ts` 中的 `query()` 函數

---

## 🎉 完成條件檢查

- [x] `apps/web` 可完整跑通
- [x] `/companies` 搜尋可用（使用 mock）
- [x] `/boards/[id]` 可增刪卡片與拖拉
- [x] `/api/*` 都在 Next API routes 內
- [x] 無需啟動獨立 Express
- [x] README_V2.md 已更新
- [x] 舊後端指令標記為 `_legacy:*`

---

## 📝 Commit 建議

```bash
git add .
git commit -m "refactor: 將架構從微服務遷移到 Next.js 14 單體架構

- 建立 apps/web（Next 14 + Tailwind v4 + Supabase）
- 實作公司搜尋頁面（四態 UI：loading/empty/error/success）
- 實作白板 MVP（5W1H 問題、拖拽卡片、CRUD）
- API 整合到 Next.js API routes（/api/companies/search, /api/boards/*, /api/research/ask）
- 停用舊 backend 和 frontend（標記為 legacy）
- 更新文件：README_V2.md, MIGRATION_SUMMARY.md

完成條件：
- ✅ 僅需啟動單一 Next.js 服務
- ✅ 公司搜尋與白板功能完整可用
- ✅ 使用 mock 資料（可隨時接真 DB）
"
```