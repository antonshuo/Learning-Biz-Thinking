# Gemini API 整合完成文件

## 修改摘要

已完成 Gemini API 的整合，實現以下功能：

1. **Provider 鎖定**：強制使用 Gemini 作為 LLM provider
2. **模型配置**：從 `.env` 讀取模型名稱，預設為 `gemini-2.0-flash-exp`
3. **Fallback 機制**：模型失敗時自動嘗試 `gemini-1.5-flash` 和 `gemini-1.5-pro`
4. **Citations-only 降級**：API 失敗時回退到基本引用模式
5. **完整日誌**：記錄所有 LLM 調用與錯誤

## 修改的檔案

### 1. `.env.local` 與 `.env.local.example`
```diff
--- a/.env.local.example
+++ b/.env.local.example
 # Research Mode（調研模式）
-# true = Mock 模式（測試用，不消耗 API）
-# false = Grounded 模式（真實檢索，需要 AI API key）
 USE_MOCK_RESEARCH=false

-# AI Services（真實調研必填，二選一或同時存在）
+# LLM Provider（AI 提供者）
+# 選項: gemini | anthropic | openai
+# 建議使用 gemini（免費且效果好）
+LLM_PROVIDER=gemini
+
+# Gemini API（推薦使用）
+# 取得方式: https://aistudio.google.com/app/apikey
+GEMINI_API_KEY=xxx
+GEMINI_MODEL=gemini-2.0-flash-exp
+
+# AI Services（備用選項，若不使用 Gemini）
 OPENAI_API_KEY=sk-proj-xxx
 ANTHROPIC_API_KEY=sk-ant-xxx
```

### 2. `lib/research/grounded-summarize.ts`

完全重寫，主要變更：

#### 新增 Provider 選擇邏輯
```typescript
function pickLLMProvider(): 'gemini' | 'anthropic' | 'openai' | null {
  const provider = process.env.LLM_PROVIDER?.toLowerCase()

  // 如果明確指定 gemini，則強制使用
  if (provider === 'gemini') {
    return 'gemini'
  }

  // 否則依序檢查可用的 API key
  if (process.env.GEMINI_API_KEY) return 'gemini'
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic'
  if (process.env.OPENAI_API_KEY) return 'openai'

  return null
}
```

#### Gemini 實作與 Fallback
```typescript
async function callGemini(
  question: string,
  sources: ResearchSource[],
  companyName: string
): Promise<GroundedAnswer> {
  const apiKey = process.env.GEMINI_API_KEY
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp'

  const fallbackModels = ['gemini-1.5-flash', 'gemini-1.5-pro']
  const modelsToTry = [modelName, ...fallbackModels]

  for (let i = 0; i < modelsToTry.length; i++) {
    const currentModel = modelsToTry[i]

    try {
      console.log(`[llm] provider=gemini model=${currentModel}`)

      const genAI = new GoogleGenerativeAI(apiKey)
      const model = genAI.getGenerativeModel({ model: currentModel })

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1000,
        },
      })

      // ... 解析和回傳
    } catch (error) {
      console.error(`[llm] error provider=gemini model=${currentModel} ...`)

      // 嘗試下一個模型或回退到 citations-only
    }
  }
}
```

#### Citations-only 降級模式
```typescript
function createCitationsOnlyResponse(
  sources: ResearchSource[],
  reason: string
): GroundedAnswer {
  // 從來源中提取 3-5 條 bullets
  const bullets: string[] = []

  for (const source of sources.slice(0, 5)) {
    const firstSentence = source.content.split(/[。！？.!?]/)[0].trim()
    if (firstSentence && firstSentence.length > 10) {
      bullets.push(firstSentence.slice(0, 100))
    }
  }

  return {
    answer: `根據 ${sources.length} 個來源，我們找到了相關資訊。${reason}，目前僅提供原始資料引用。`,
    bullets: bullets.slice(0, 5),
    confidence: 0.3,
    citations: generateCitations(sources),
    gaps: [reason, '建議啟用 AI 總結功能以獲得更好的分析'],
    hasEnoughSources: hasEnoughSources(sources),
  }
}
```

## 執行指令

```bash
# 1. 確認 .env.local 已正確設定
cat apps/web/.env.local

# 2. 重啟開發伺服器（如果正在執行）
# 按 Ctrl+C 停止，然後重新啟動
cd apps/web
npm run dev

# 3. 開啟瀏覽器測試
open http://localhost:3000
```

## 驗收步驟

### 測試 1：正常情況（Gemini API 正常）

**設定**：
```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=AIzaSyCWNtWoYipBQ0q8K6G6ORy2_NWpoSzNUMg
GEMINI_MODEL=gemini-2.0-flash-exp
USE_MOCK_RESEARCH=false
```

**操作**：
1. 在 `/companies` 頁面搜尋公司（例如：Airbnb）
2. 點擊「開始分析」創建白板
3. 點擊任意問題（例如：「這家公司的核心產品或服務是什麼？」）

**預期結果**：
- ✅ 終端顯示：`[llm] provider=gemini model=gemini-2.0-flash-exp`
- ✅ 卡片顯示 AI 生成的完整回答（2-3 句話）
- ✅ 有 3-5 個關鍵要點（bullets）
- ✅ 底部顯示 2+ 個引用來源（官網、Wikipedia 等）
- ✅ 顯示信心度（confidence）：0.5-0.9
- ✅ 沒有「AI 服務暫時無法使用」或「尚未啟用 AI 總結」訊息

### 測試 2：模型不存在（Fallback 機制）

**設定**：
```env
GEMINI_MODEL=gemini-invalid-model-name
```

**操作**：
重複測試 1 的步驟

**預期結果**：
- ✅ 終端顯示：
  ```
  [llm] provider=gemini model=gemini-invalid-model-name
  [llm] error provider=gemini model=gemini-invalid-model-name code=404 ...
  [llm] Trying fallback model: gemini-1.5-flash
  [llm] provider=gemini model=gemini-1.5-flash
  ```
- ✅ 最終成功使用 fallback 模型
- ✅ 卡片顯示正常的 AI 回答

### 測試 3：無 API Key（Citations-only 模式）

**設定**：
```env
# 移除或註解掉 GEMINI_API_KEY
# GEMINI_API_KEY=
```

**操作**：
重複測試 1 的步驟

**預期結果**：
- ✅ 終端顯示：`[llm] No API key configured, using citations-only mode`
- ✅ 卡片顯示：
  - 答案：「根據 X 個來源，我們找到了相關資訊。尚未啟用 AI 總結，目前僅提供原始資料引用。」
  - 有 3-5 個從原始來源提取的要點
  - 有引用來源
  - 信心度：0.3
  - Gaps 中包含：「尚未啟用 AI 總結」
- ✅ 不報 500 錯誤

### 測試 4：檢查日誌格式

**預期終端輸出格式**：
```
[Research] Starting research for Airbnb
[Research] Company info: { id: '...', name: 'Airbnb', ... }
[Research] Collected 2 raw sources
[Research] After dedup: 2 unique sources
[llm] provider=gemini model=gemini-2.0-flash-exp
[Research] Generated answer with confidence 0.85
```

## 故障排除

### 問題 1：顯示「AI 服務暫時無法使用」
**原因**：Gemini API 調用失敗且所有 fallback 模型也失敗

**解決方案**：
1. 檢查 API key 是否有效：https://aistudio.google.com/app/apikey
2. 檢查網路連線
3. 查看終端錯誤訊息中的 `code` 和 `msg`
4. 嘗試手動設定 `GEMINI_MODEL=gemini-1.5-flash`

### 問題 2：回應不是 JSON 格式
**原因**：Gemini 回傳格式錯誤

**解決方案**：
- 已內建 JSON 解析容錯機制（移除 markdown 代碼塊標記）
- 如果仍然失敗，會自動 fallback 到 citations-only 模式

### 問題 3：引用來源為空
**原因**：官網和 Wikipedia 都抓取失敗

**解決方案**：
- 這是預期行為，系統會回傳「來源不足」的 citations-only 回應
- 檢查公司網站 URL 是否正確
- 檢查公司名稱是否在 Wikipedia 有條目

## 安全性

1. ✅ `GEMINI_API_KEY` 僅在 server 端使用
2. ✅ 使用 `export const runtime = 'nodejs'` 確保 API route 在 Node.js runtime 執行
3. ✅ `.gitignore` 已包含 `.env.local`（預設由 Next.js 提供）
4. ✅ 不在 client 端暴露任何 API keys

## 未來改進建議

1. **多 Provider 支援**：目前僅實作 Gemini，可擴展至 Anthropic Claude 和 OpenAI
2. **快取機制**：相同問題 + 公司的回答可快取 24 小時
3. **串流回應**：使用 Gemini 的 `generateContentStream` 提供即時回應
4. **成本監控**：記錄每次 API 調用的 token 使用量

## 相關連結

- Gemini API 文件：https://ai.google.dev/docs
- 取得 API Key：https://aistudio.google.com/app/apikey
- Next.js Server Actions：https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
