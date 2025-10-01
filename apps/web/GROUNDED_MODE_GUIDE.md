# 🎯 Grounded Mode 驗收指南

## 概述

**Grounded Mode** 是真實檢索調研模式，確保 AI 回答基於可信來源而非編造。

### 核心原則
1. ✅ **檢索優先**：先檢索可信來源，再總結
2. ✅ **來源引用**：所有回答必須附帶來源
3. ✅ **誠實回應**：無來源時回答「缺乏資料」，不編故事
4. ✅ **置信度評分**：根據來源數量和質量給出可信度

---

## 檢索管線架構

### 1. DB-First
從 Supabase 取公司基本資料（name, website, yc_batch, description）

### 2. Sources Collectors
- **officialSiteFetcher** ✅：抓取公司官網首頁與 /about（最多 3,000 字）
- **wikipediaFetcher** ✅：維基百科 infobox + lead 段落
- **ycProfileFetcher** 🔜：YC 批次資訊頁面（TODO）
- **newsFetcher** 🔜：Google SERP 或 Brave Search 新聞（TODO）

### 3. Dedup + Ranking
- 以 domain 去重
- 按優先級排序：官方 > wiki > YC > 新聞
- 過濾內容太短的來源（< 100 字）

### 4. Grounded Summarize
- 嚴格限制：只能根據 sources[] 生成
- 最少 2 個來源才給「肯定」語氣
- 只有 1 個來源則降低 confidence，補充 gaps

### 5. Citations Storage
引用資訊存入 research_results 與 sources 表

---

## 環境配置

### .env.local 設定

```bash
# 1. 調研模式（必填）
USE_MOCK_RESEARCH=false  # false = 真實檢索，true = mock

# 2. AI Services（二選一或同時存在）
OPENAI_API_KEY=sk-proj-xxxxx
ANTHROPIC_API_KEY=sk-ant-xxxxx

# 3. Search APIs（可選）
SERPER_API_KEY=xxxxx     # Google SERP
BRAVE_API_KEY=xxxxx      # Brave Search
```

### 模式切換

**Mock 模式**（測試用，不消耗 API）：
```bash
USE_MOCK_RESEARCH=true
```

**Grounded 模式**（真實檢索）：
```bash
USE_MOCK_RESEARCH=false
ANTHROPIC_API_KEY=sk-ant-xxxxx  # 或 OPENAI_API_KEY
```

---

## 驗收測試

### 前置條件

1. ✅ 確認環境變數已設定：
```bash
cd apps/web
cat .env.local | grep USE_MOCK_RESEARCH
# 應顯示：USE_MOCK_RESEARCH=false

cat .env.local | grep ANTHROPIC_API_KEY
# 應顯示：ANTHROPIC_API_KEY=sk-ant-xxxxx（或 OPENAI_API_KEY）
```

2. ✅ 確認伺服器運行：
```bash
npm run dev
# 應顯示：✓ Ready in xxxx ms
```

---

### 測試 1：有足夠來源的公司（Airbnb）

#### 步驟
1. 開啟瀏覽器：`http://localhost:3000/companies`
2. 點擊 **Airbnb** 的「建立分析白板 →」
3. 點擊左側問題：**「這家公司的核心產品或服務是什麼？」**
4. 等待 5-10 秒

#### 預期結果 ✅
- [ ] Answer 卡片顯示：**Airbnb 是短期住宿租賃平台**（不是「企業數據分析平台」）
- [ ] 卡片底部顯示 **2+ 個來源**（如「官網」+「Wikipedia」）
- [ ] 每個來源可點擊，開啟新分頁查看
- [ ] `confidence` 約 0.75-0.90（因為有多個來源）
- [ ] 如果來源不完整，顯示「研究缺口」區塊

---

### 測試 2：有足夠來源的公司（Stripe）

#### 步驟
1. 點擊 **Stripe** 的「建立分析白板 →」
2. 點擊問題：**「商業模式是什麼？」**
3. 等待 5-10 秒

#### 預期結果 ✅
- [ ] 回答內容與 Stripe 實際業務一致（線上支付處理）
- [ ] 顯示來源（官網 + Wikipedia）
- [ ] 關鍵要點至少 3-4 個
- [ ] confidence > 0.70

---

### 測試 3：缺乏來源的測試

#### 步驟
1. 暫時關閉網路：
```bash
# macOS
sudo ifconfig en0 down

# 或移除 API key
nano .env.local
# 將 ANTHROPIC_API_KEY 清空
```

2. 重新整理瀏覽器
3. 點擊任一問題

#### 預期結果 ✅
- [ ] 顯示「**目前缺乏可信來源**」
- [ ] `confidence` < 0.30
- [ ] **研究缺口**區塊顯示：
  - 「無法找到公司官網資料」
  - 「維基百科無相關條目」
  - 「需要更多官方資料」
- [ ] **不會瞎編內容**

#### 恢復網路
```bash
# macOS
sudo ifconfig en0 up
```

---

### 測試 4：Mock 模式驗證

#### 步驟
1. 編輯 `.env.local`：
```bash
USE_MOCK_RESEARCH=true
```

2. 重啟伺服器：
```bash
# Ctrl+C 停止
npm run dev
```

3. 點擊任一問題

#### 預期結果 ✅
- [ ] 約 2 秒後返回
- [ ] 回答顯示：「這是 Mock 模式的測試回答」
- [ ] bullets 包含「Mock 模式：未進行真實檢索」
- [ ] 來源只有 1 個假連結
- [ ] `hasEnoughSources: false`

---

## UI 驗證

### Answer 卡片應包含

1. **回答文字**：簡潔的答案（2-3 句話）
2. **關鍵要點**：3-4 個 bullet points
3. **可信度**：百分比顯示（如「可信度: 75%」）
4. **資訊來源**：
   - 最多顯示 3 個來源 chips
   - 格式：🔗 官網 / 🔗 Wikipedia / 🔗 YC
   - 可點擊開啟新分頁
5. **研究缺口**（如有）：
   - 橘色警告圖示 ⚠
   - 列出需要補充的資訊

### 截圖示意

```
┌────────────────────────────────────┐
│ ANSWER                         ✕   │
│ WHAT 回答                          │
├────────────────────────────────────┤
│ Airbnb 是一個短期住宿租賃平台，   │
│ 連接房東與旅客...                 │
│                                    │
│ 關鍵要點                          │
│ • 核心產品：住宿預訂平台          │
│ • 目標客戶：旅客和房東            │
│ • 收入模式：交易手續費            │
│                                    │
│ 可信度: 85%                       │
│                                    │
│ 資訊來源                          │
│ [🔗 官網] [🔗 Wikipedia]          │
│                                    │
│ 研究缺口 (如有)                   │
│ ⚠ 缺乏最新財報資料                │
└────────────────────────────────────┘
```

---

## API 測試

### 測試真實 API

```bash
curl -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  -d '{
    "questionText": "Airbnb 的核心產品是什麼？",
    "category": "what",
    "companyId": "2f45a551-2cfe-40e8-b879-afbb99e781fc"
  }' | jq
```

**預期輸出**（5-10 秒）：
```json
{
  "answer": "Airbnb 是短期住宿租賃平台...",
  "bullets": [
    "核心產品：住宿預訂平台",
    "目標客戶：旅客和房東",
    "收入模式：交易手續費"
  ],
  "sources": [
    {
      "title": "Airbnb Official Website",
      "url": "https://airbnb.com",
      "sourceType": "official"
    },
    {
      "title": "Wikipedia: Airbnb",
      "url": "https://en.wikipedia.org/wiki/Airbnb",
      "sourceType": "wikipedia"
    }
  ],
  "confidence": 0.85,
  "gaps": [],
  "hasEnoughSources": true
}
```

---

## 日誌驗證

### 正常檢索日誌

在 terminal 應看到：
```
[API] Starting grounded research for: Airbnb
[API] Question: 這家公司的核心產品或服務是什麼？
[Research] Starting research for Airbnb
[Research] Company info: { id: '...', name: 'Airbnb', website: 'https://airbnb.com' }
[Research] Collected 2 raw sources
[Research] After dedup: 2 unique sources
[Research] Generated answer with confidence 0.85
POST /api/research/ask 200 in 5234ms
```

### 來源不足日誌

```
[Research] Collected 0 raw sources
[Research] After dedup: 0 unique sources
[Research] Generated answer with confidence 0.1
```

---

## 常見問題

### Q1: 顯示「缺乏可信來源」但公司確實存在？

**可能原因**：
1. 公司官網無法訪問（CORS / timeout）
2. Wikipedia 無該公司條目
3. 網路連線問題

**解決方式**：
```bash
# 手動測試官網
curl -I https://stripe.com

# 檢查 Wikipedia API
curl "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=Stripe&format=json"
```

### Q2: 回答不準確或太籠統？

**可能原因**：
- 官網內容提取不完整
- Wikipedia 資訊過時

**改進方式**：
- 增加更多來源（新聞、YC profile）
- 調整 prompt 讓 AI 更專注於特定領域

### Q3: 速度太慢（> 15 秒）？

**可能原因**：
- 官網響應慢
- AI API 延遲高

**優化方式**：
- 減少 fetch timeout（目前 10 秒）
- 使用更快的 AI model（如 gpt-3.5-turbo）
- 啟用 caching

---

## Unified Diff 摘要

### 新增檔案

```
apps/web/lib/research/
├── types.ts                    # 型別定義
├── index.ts                    # 主檢索管線
├── fetchers/
│   ├── official-site.ts        # 官網抓取
│   └── wikipedia.ts            # Wikipedia 抓取
├── source-processor.ts         # 去重排序
└── grounded-summarize.ts       # AI 總結

apps/web/GROUNDED_MODE_GUIDE.md  # 本文件
```

### 修改檔案

```diff
--- a/apps/web/app/api/research/ask/route.ts
+++ b/apps/web/app/api/research/ask/route.ts
@@ -1,4 +1,7 @@
+// Research API - Grounded Mode
+import { conductResearch, shouldUseMock } from '@/lib/research'
+
+export const runtime = 'nodejs'  # 新增：使用 Node.js runtime

--- a/apps/web/components/Board.tsx
+++ b/apps/web/components/Board.tsx
@@ -118,6 +140,41 @@
+          {/* 資訊來源 */}
+          {card.content.sources && card.content.sources.length > 0 && (
+            <div>
+              <h4 className="text-xs font-medium text-gray-500 mb-2">資訊來源</h4>
+              ...
+            </div>
+          )}
+
+          {/* 研究缺口 */}
+          {card.content.gaps && card.content.gaps.length > 0 && (
+            <div className="pt-2 border-t border-gray-200">
+              ...
+            </div>
+          )}

--- a/apps/web/.env.local
+++ b/apps/web/.env.local
@@ +6,0 +7,10 @@
+# Research Mode
+USE_MOCK_RESEARCH=false
+
+# AI Services (二選一或同時存在)
+OPENAI_API_KEY=
+ANTHROPIC_API_KEY=
```

---

## 成功指標

### 必須通過 ✅
- [ ] Airbnb 回答正確（不是「企業數據分析平台」）
- [ ] Stripe 回答正確（線上支付處理）
- [ ] 顯示真實來源連結（可點擊）
- [ ] 無來源時顯示「缺乏資料」（不編故事）
- [ ] confidence 計算正確（2+ 來源 > 0.70）

### 進階目標 🎯
- [ ] 回答品質：準確、簡潔、專業
- [ ] 速度：< 10 秒返回
- [ ] 來源多樣性：官網 + Wikipedia + 其他
- [ ] UI 體驗：引用清晰、缺口明確

---

**Grounded Mode 已完成！** 🎉

基於真實來源的調研系統現在可以確保所有回答都有可信依據。
