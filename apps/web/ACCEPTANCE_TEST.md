# 🎯 完整驗收測試

## 前置條件

```bash
# 1. 確認伺服器運行
npm run dev
# 應顯示：✓ Ready in 1938ms

# 2. 確認 .env.local 設定正確
cat .env.local | grep SUPABASE_URL
# 應顯示：NEXT_PUBLIC_SUPABASE_URL=https://zusghntrakswrcrbxxkp.supabase.co
```

---

## 測試 1：Companies Search API ✅

### 測試 1.1：列出所有公司
```bash
curl -s "http://localhost:3000/api/companies/search" | python3 -m json.tool
```

**預期結果**：
- 返回 10 家公司（Stripe, Airbnb, Dropbox, Coinbase, DoorDash...）
- 格式為 camelCase（`foundedYear`, `yc_batch`）
- 包含 `pagination` 資訊

### 測試 1.2：搜尋過濾
```bash
# 搜尋 Stripe
curl -s "http://localhost:3000/api/companies/search?q=stripe"

# 按產業過濾
curl -s "http://localhost:3000/api/companies/search?industry=Fintech"
```

**預期結果**：
- 搜尋結果正確過濾
- `pagination.total` 數字正確

---

## 測試 2：前端頁面（四態 UI）✅

### 測試 2.1：首頁
```bash
open http://localhost:3000
```

**驗收清單**：
- [ ] 顯示「新創分析研究平台」標題
- [ ] 有「搜尋公司」和「白板示範」按鈕
- [ ] 點擊按鈕跳轉正常

### 測試 2.2：公司搜尋頁面（四態 UI）
```bash
open http://localhost:3000/companies
```

**驗收清單**：

**Loading 狀態** (0.5 秒內)：
- [ ] 顯示 3 個脈動 skeleton 卡片
- [ ] 無內容閃爍

**Success 狀態** (載入後)：
- [ ] 顯示 10 家公司卡片
- [ ] 每張卡片包含：
  - 公司名稱
  - YC Batch 標籤（橘色）
  - 描述
  - 產業、地點、階段、融資額
  - 「建立分析白板」連結

**搜尋功能**：
- [ ] 輸入框輸入 "stripe"
- [ ] 即時顯示過濾結果（2 家 Stripe）
- [ ] 搜尋框清空後恢復顯示全部

**Empty 狀態**：
- [ ] 搜尋 "xyz123notfound"
- [ ] 顯示 🔍 圖示 + "找不到相關公司"
- [ ] 無錯誤訊息

**Error 狀態**：
- [ ] （停止伺服器）
- [ ] 重新整理頁面
- [ ] 顯示 ⚠️ + 錯誤訊息
- [ ] 顯示「SWR 將自動重試...」

---

## 測試 3：白板功能 ✅

### 測試 3.1：基礎白板
```bash
open http://localhost:3000/boards/demo
```

**驗收清單**：
- [ ] 左側顯示 5W1H 問題面板（What/Why/How/Who）
- [ ] 右側顯示空白畫布
- [ ] 頂部工具列顯示「+ 新增筆記」按鈕

### 測試 3.2：新增筆記卡片
**操作**：點擊「+ 新增筆記」按鈕

**預期結果**：
- [ ] 畫布上出現新卡片
- [ ] 標題「新筆記」
- [ ] 內容「點擊編輯...」
- [ ] 可拖拽移動

### 測試 3.3：AI 調研（Mock）
**操作**：
1. 點擊任一 What 問題（例如「這家公司的核心產品或服務是什麼？」）
2. 等待約 2 秒

**預期結果**：
- [ ] 按鈕變成「🔍 調研中...」
- [ ] 底部出現藍色提示框「AI 調研進行中」
- [ ] 2 秒後畫布上出現兩張卡片：
  - 左側：問題卡片（QUESTION 標籤）
  - 右側：回答卡片（ANSWER 標籤，包含 bullets 和可信度）

### 測試 3.4：卡片拖拽
**操作**：
1. 按住任一卡片
2. 拖動到新位置
3. 放開

**預期結果**：
- [ ] 卡片跟隨滑鼠移動
- [ ] 放開後卡片停留在新位置
- [ ] 位置已儲存（重新整理後位置不變）⚠️

### 測試 3.5：刪除卡片
**操作**：點擊卡片右上角的 ✕ 按鈕

**預期結果**：
- [ ] 卡片立即消失
- [ ] 無錯誤訊息

---

## 測試 4：真實 AI 調研（需 API Key）🔑

### 設定 API Key
```bash
# 編輯 .env.local
nano .env.local

# 添加任一 key：
OPENAI_API_KEY=sk-proj-xxxxx
# 或
ANTHROPIC_API_KEY=sk-ant-xxxxx

# 重啟伺服器
# Ctrl+C 停止，然後：
npm run dev
```

### 測試 4.1：API 測試
```bash
curl -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  --data-raw '{
    "questionText": "Stripe 的核心產品是什麼？",
    "category": "what",
    "companyId": "ef5aa5eb-6c96-4612-b440-da59cff7e66d"
  }' | python3 -m json.tool
```

**預期結果**：
- 約 5-10 秒後返回
- 包含真實 AI 生成的答案（繁體中文）
- `bullets` 包含 3-5 個要點
- `confidence` 為 0.75

### 測試 4.2：前端真實 AI
**操作**：
1. 前往 http://localhost:3000/boards/demo
2. 點擊任一問題
3. 等待 5-10 秒

**預期結果**：
- [ ] 回答卡片顯示真實 AI 答案（較長且詳細）
- [ ] 答案為繁體中文
- [ ] 包含基於公司資料的具體分析

### 測試 4.3：資料庫儲存
**操作**：
1. 前往 Supabase Dashboard
2. 查看 `research_queries` 表
3. 查看 `research_results` 表

**預期結果**：
- [ ] `research_queries` 有新記錄
- [ ] `research_results` 包含 AI 答案
- [ ] `key_insights` 包含 bullets 陣列

---

## 測試 5：效能與錯誤處理 ✅

### 測試 5.1：API 效能
```bash
# 測試 10 次搜尋 API
for i in {1..10}; do
  time curl -s "http://localhost:3000/api/companies/search?q=stripe" > /dev/null
done
```

**預期結果**：
- 每次請求 < 1 秒
- 無錯誤

### 測試 5.2：並發請求
```bash
# 同時發送 5 個請求
for i in {1..5}; do
  curl -s "http://localhost:3000/api/companies/search" &
done
wait
```

**預期結果**：
- 全部成功返回
- 無 500 錯誤

### 測試 5.3：錯誤處理
```bash
# 測試無效 board ID
curl "http://localhost:3000/api/boards/invalid-uuid-123"
```

**預期結果**：
- 返回 404 或適當錯誤
- 有清晰的錯誤訊息

---

## 驗收總結

### ✅ 必須通過
- [ ] 測試 1.1：列出所有公司
- [ ] 測試 1.2：搜尋過濾
- [ ] 測試 2.2：四態 UI（Loading/Success/Empty/Error）
- [ ] 測試 3.2：新增卡片
- [ ] 測試 3.3：AI 調研（Mock）
- [ ] 測試 3.5：刪除卡片

### 🔑 有 API Key 時通過
- [ ] 測試 4.1：真實 AI API
- [ ] 測試 4.2：前端真實 AI
- [ ] 測試 4.3：資料庫儲存

### ⚠️ 已知限制
- 卡片位置重新整理後會遺失（需要 PATCH API 實作完整）
- 白板需要使用者登入才能真正儲存（目前 RLS 會阻擋）

---

## 快速驗收指令

```bash
# 一鍵測試所有 API
echo "=== 測試 Companies API ===" && \
curl -s "http://localhost:3000/api/companies/search?q=stripe" | python3 -m json.tool | head -30 && \
echo "\n=== 測試 Research API (Mock) ===" && \
curl -s -X POST http://localhost:3000/api/research/ask \
  -H "Content-Type: application/json" \
  --data-raw '{"questionText":"核心產品？","category":"what"}' | python3 -m json.tool | head -30

echo "\n✅ API 測試完成！"
echo "請開啟瀏覽器測試前端："
echo "  open http://localhost:3000/companies"
echo "  open http://localhost:3000/boards/demo"
```