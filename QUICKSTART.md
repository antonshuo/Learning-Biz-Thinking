# 🚀 快速啟動指南

## 當前狀態

✅ **專案已成功瘦身到單一 Next.js 14 架構**
✅ **開發伺服器正在運行**: http://localhost:3000

---

## 立即測試

### 1. 打開首頁
```bash
open http://localhost:3000
```
應該看到首頁，包含兩個按鈕：
- 「搜尋公司」→ `/companies`
- 「白板示範」→ `/boards/demo`

---

### 2. 測試公司搜尋功能
```bash
open http://localhost:3000/companies
```

**驗收清單**:
- [ ] 頁面載入時顯示 3 個 skeleton 卡片（0.8 秒）
- [ ] 載入完成後顯示 3 家公司：Stripe, Airbnb, Dropbox
- [ ] 每個卡片包含：
  - 公司名稱
  - YC batch 標籤（橘色）
  - 描述
  - 產業、地點、階段、融資額
  - 「建立分析白板」連結
- [ ] 搜尋框輸入 "stripe" → 只顯示 Stripe
- [ ] 搜尋框輸入 "xyz" → 顯示空狀態（🔍 圖示 + "找不到相關公司"）

---

### 3. 測試白板功能
```bash
open http://localhost:3000/boards/demo
```

**驗收清單**:
- [ ] 左側面板顯示 5W1H 問題列表：
  - What - 產品與服務（4 個問題）
  - Why - 市場機會（4 個問題）
  - How - 成長策略（4 個問題）
  - Who - 團隊背景（4 個問題）
- [ ] 點擊任一問題按鈕：
  1. 按鈕變成「🔍 調研中...」
  2. 底部出現藍色提示框
  3. 2 秒後畫布上出現兩張卡片：
     - 問題卡片（左側，綠色邊框）
     - 回答卡片（右側，白色，包含 bullets、sources、confidence）
- [ ] 拖拽卡片：
  - 按住卡片拖動
  - 放開後卡片停留在新位置
- [ ] 點擊「+ 新增筆記」按鈕：
  - 畫布上出現新的筆記卡片
  - 標題「新筆記」
  - 內容「點擊編輯...」
- [ ] 點擊卡片右上角的 ✕ 按鈕：
  - 卡片立即消失

---

### 4. 測試 API 端點

**搜尋 API**
```bash
curl http://localhost:3000/api/companies/search?query=stripe | jq
```
預期：返回包含 Stripe 的 JSON，包含 `data` 和 `pagination` 欄位

**白板 API**
```bash
curl http://localhost:3000/api/boards/demo | jq
```
預期：返回白板資料，包含 `id`, `title`, `cards`

**調研 API**
```bash
curl -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  -d '{
    "questionText": "這家公司的核心產品是什麼？",
    "category": "what",
    "companyId": "1"
  }' | jq
```
預期：2 秒後返回包含 `answer`, `bullets`, `sources`, `confidence` 的 JSON

---

## 停止伺服器

```bash
# 找到進程
lsof -ti:3000

# 終止進程
kill $(lsof -ti:3000)
```

或在終端按 `Ctrl + C`

---

## 重新啟動

```bash
cd /Users/xushuozhan/Vibecoding\ 產品彙整/vibecoding\ 新創搜尋
npm run dev
```

---

## 目錄結構

```
apps/web/
├── app/
│   ├── page.tsx                      # 首頁
│   ├── layout.tsx                    # 根佈局
│   ├── globals.css                   # 全域樣式
│   ├── companies/
│   │   └── page.tsx                  # 公司搜尋頁面
│   ├── boards/
│   │   └── [id]/
│   │       └── page.tsx              # 白板頁面
│   └── api/
│       ├── companies/
│       │   └── search/
│       │       └── route.ts          # GET /api/companies/search
│       ├── boards/
│       │   └── [id]/
│       │       ├── route.ts          # GET/PUT /api/boards/:id
│       │       └── cards/
│       │           └── route.ts      # CRUD /api/boards/:id/cards
│       └── research/
│           └── ask/
│               └── route.ts          # POST /api/research/ask
├── components/
│   ├── SearchBar.tsx                 # 搜尋框
│   ├── CompanyList.tsx               # 公司列表
│   ├── Board.tsx                     # 白板畫布
│   └── QuestionPanel.tsx             # 問題面板
├── lib/
│   ├── db.ts                         # Supabase 連線
│   └── normalizers.ts                # 資料轉換器
├── types/
│   ├── company.ts                    # Company 型別
│   ├── card.ts                       # Card 型別
│   ├── board.ts                      # Board 型別
│   └── index.ts                      # 統一匯出
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── .env.local.example                # 環境變數範本
```

---

## 下一步

### 選項 A: 連接真實資料庫

1. **使用 Supabase（推薦）**
   ```bash
   # 1. 登入 Supabase 建立專案
   # 2. 複製 URL 和 anon key
   cp .env.local.example .env.local
   # 3. 編輯 .env.local 填入連線資訊
   # 4. 在 Supabase SQL Editor 執行 database/init.sql
   ```

2. **修改 API 使用真實 DB**
   - 編輯 `app/api/companies/search/route.ts`
   - 取消註解底部的 Supabase 查詢代碼
   - 移除 MOCK_COMPANIES 陣列

### 選項 B: 整合真實 AI 調研

1. **獲取 API Keys**
   ```bash
   # OpenAI: https://platform.openai.com/api-keys
   # Anthropic: https://console.anthropic.com/
   ```

2. **更新環境變數**
   ```bash
   OPENAI_API_KEY=sk-...
   ANTHROPIC_API_KEY=sk-...
   ```

3. **修改調研 API**
   - 編輯 `app/api/research/ask/route.ts`
   - 取消註解底部的 OpenAI/Anthropic 代碼
   - 移除 mockResponses 物件

### 選項 C: 部署到 Vercel

```bash
npm i -g vercel
vercel
```

---

## 需要幫助？

- 查看完整文件：`README_V2.md`
- 遷移總結：`MIGRATION_SUMMARY.md`
- 技術架構：參考 `apps/web/` 目錄結構