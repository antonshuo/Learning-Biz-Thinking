// Grounded AI 總結：嚴格基於來源生成回答
import { GoogleGenerativeAI } from '@google/generative-ai'
import type { ResearchSource, GroundedAnswer } from './types'
import { generateCitations, hasEnoughSources } from './source-processor'

/**
 * 選擇 LLM Provider
 */
function pickLLMProvider(): 'gemini' | 'anthropic' | 'openai' | null {
  const provider = process.env.LLM_PROVIDER?.toLowerCase()

  // 如果明確指定 gemini，則強制使用
  if (provider === 'gemini') {
    return 'gemini'
  }

  // 否則依序檢查可用的 API key
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY) {
    return 'gemini'
  }

  if (process.env.ANTHROPIC_API_KEY) {
    return 'anthropic'
  }

  if (process.env.OPENAI_API_KEY) {
    return 'openai'
  }

  return null
}

/**
 * 基於真實來源的 AI 總結
 * 嚴格限制：只能根據 sources[] 生成內容
 */
export async function groundedSummarize(
  question: string,
  sources: ResearchSource[],
  companyName: string
): Promise<GroundedAnswer> {
  const enoughSources = hasEnoughSources(sources)

  // 如果來源不足，返回 citations-only 降級結果
  if (!enoughSources || sources.length === 0) {
    return createCitationsOnlyResponse(sources, '來源不足：無法找到足夠的可信資料')
  }

  // 選擇 LLM provider
  const provider = pickLLMProvider()

  if (!provider) {
    console.log('[llm] No API key configured, using citations-only mode')
    return createCitationsOnlyResponse(sources, '尚未啟用 AI 總結')
  }

  // 目前僅支援 Gemini
  if (provider !== 'gemini') {
    console.log(`[llm] provider=${provider} not supported yet, using citations-only mode`)
    return createCitationsOnlyResponse(sources, 'AI 總結功能開發中')
  }

  // 呼叫 Gemini API
  try {
    console.log('[llm] provider=gemini model=', process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite')
    return await callGemini(question, sources, companyName)
  } catch (error: any) {
    console.error('[gemini] failed', error?.message)
    return createCitationsOnlyResponse(sources, 'AI 總結暫時無法使用')
  }
}

/**
 * 呼叫 Gemini API
 */
async function callGemini(
  question: string,
  sources: ResearchSource[],
  companyName: string
): Promise<GroundedAnswer> {
  // 讀取環境變數（支援 GEMINI_API_KEY 或 GOOGLE_AI_API_KEY）
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite'

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY / GOOGLE_AI_API_KEY not configured')
  }

  // 構建 prompt
  const prompt = buildResearchPrompt(question, sources, companyName)

  // 定義 fallback 模型清單
  const fallbackModels = ['gemini-1.5-flash', 'gemini-1.5-pro']
  const modelsToTry = [modelName, ...fallbackModels]

  // 逐一嘗試模型
  for (let i = 0; i < modelsToTry.length; i++) {
    const currentModel = modelsToTry[i]

    try {
      console.log(`[llm] provider=gemini model=${currentModel}`)

      const genAI = new GoogleGenerativeAI(apiKey)
      const model = genAI.getGenerativeModel({
        model: currentModel,
      })

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 3000,
        },
      })

      const response = result.response
      const text = response.text()

      if (!text) {
        throw new Error('Empty response from Gemini')
      }

      // 解析 JSON
      const parsed = parseGeminiResponse(text)

      return {
        answer: parsed.answer,
        bullets: parsed.bullets || [],
        confidence: parsed.confidence || 0.5,
        citations: generateCitations(sources),
        gaps: parsed.gaps || [],
        hasEnoughSources: hasEnoughSources(sources),
      }
    } catch (error: any) {
      const errorMsg = error?.message || 'Unknown error'
      const statusCode = error?.status || error?.statusCode || 'unknown'

      console.error(`[gemini] failed model=${currentModel} code=${statusCode}`, errorMsg)

      // 如果是最後一個模型，則回退到 citations-only
      if (i === modelsToTry.length - 1) {
        console.error('[gemini] All models failed, falling back to citations-only mode')
        return createCitationsOnlyResponse(sources, `Gemini API 失敗: ${extractErrorReason(error)}`)
      }

      // 否則繼續嘗試下一個模型
      console.log(`[llm] Trying fallback model: ${modelsToTry[i + 1]}`)
    }
  }

  // 理論上不會執行到這裡
  return createCitationsOnlyResponse(sources, 'AI 總結失敗')
}

/**
 * 構建研究 prompt
 */
function buildResearchPrompt(
  question: string,
  sources: ResearchSource[],
  companyName: string
): string {
  const sourceTexts = sources
    .map((source, index) => {
      return `[來源 ${index + 1}] ${source.title}\nURL: ${source.url}\n內容：${source.content.slice(0, 3000)}\n`
    })
    .join('\n---\n\n')

  return `你是一位資深的新創企業研究分析師，專門進行深度調研。你的任務是基於提供的來源資料，針對問題提供詳細、深入的分析報告。

**嚴格規則**：
1. 只能根據提供的 [來源] 資料生成答案，嚴禁編造或推測
2. 答案必須詳細、有深度，包含具體數據、事實和細節
3. 從多個角度分析問題，提供全面的洞察
4. 如果來源資料不足，明確說明「資料不足」，但仍需盡可能詳細分析已有資訊
5. 必須使用繁體中文，專業且易懂
6. 回答格式必須是 JSON

**輸出格式**：
{
  "answer": "詳細的深度分析（5-8 句話，包含具體事實、數據、趨勢分析，以及背景脈絡。需要有調研報告的深度和專業性）",
  "bullets": [
    "關鍵發現 1：具體的數據或事實描述",
    "關鍵發現 2：具體的數據或事實描述",
    "關鍵發現 3：具體的數據或事實描述",
    "關鍵發現 4：具體的數據或事實描述",
    "關鍵發現 5：具體的數據或事實描述"
  ],
  "confidence": 0.75,
  "gaps": ["資料缺口 1", "資料缺口 2"]
}

**回答要求**：
- answer 欄位需要包含：背景說明、具體數據/事實、趨勢分析、重要發現
- bullets 需要 4-6 個要點，每個要點要具體、有內容，不能太籠統
- 盡可能引用來源中的具體數字、日期、人名、產品名稱等細節
- 分析要有邏輯性和結構性

**confidence 計算規則**：
- 2+ 個獨立來源，資訊完整：0.75-0.90
- 1 個來源，但資訊完整：0.60-0.75
- 多個來源，但資訊片段：0.50-0.70
- 資料不完整或模糊：< 0.50

**調研對象**：
公司：${companyName}
研究問題：${question}

**來源資料**：
${sourceTexts}

請根據以上來源進行深度分析，提供詳細的調研報告式回答。輸出純 JSON 格式（不要包含 markdown 代碼塊標記）。`
}

/**
 * 提取錯誤原因（簡短版本）
 */
function extractErrorReason(error: any): string {
  const msg = error?.message || ''

  if (msg.includes('API key expired')) {
    return 'API key 已過期'
  }
  if (msg.includes('API_KEY_INVALID')) {
    return 'API key 無效'
  }
  if (msg.includes('quota')) {
    return 'API 配額已用盡'
  }
  if (msg.includes('404')) {
    return '模型不存在'
  }
  if (msg.includes('timeout')) {
    return 'API 請求逾時'
  }

  return 'API 呼叫失敗'
}

/**
 * 解析 Gemini 回應
 */
function parseGeminiResponse(text: string): {
  answer: string
  bullets: string[]
  confidence: number
  gaps: string[]
} {
  // 移除可能的 markdown 代碼塊標記
  let cleanText = text.trim()
  cleanText = cleanText.replace(/^```json\s*/i, '')
  cleanText = cleanText.replace(/^```\s*/, '')
  cleanText = cleanText.replace(/\s*```$/, '')
  cleanText = cleanText.trim()

  // 嘗試提取 JSON
  const jsonMatch = cleanText.match(/\{[\s\S]*\}/)
  const jsonText = jsonMatch ? jsonMatch[0] : cleanText

  try {
    const parsed = JSON.parse(jsonText)
    return {
      answer: parsed.answer || '無法解析回答',
      bullets: Array.isArray(parsed.bullets) ? parsed.bullets : [],
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps : [],
    }
  } catch (error) {
    console.error('[llm] Failed to parse JSON response:', error)
    throw new Error('Failed to parse Gemini response as JSON')
  }
}

/**
 * 創建 citations-only 降級回應
 */
function createCitationsOnlyResponse(
  sources: ResearchSource[],
  reason: string
): GroundedAnswer {
  // 從來源中提取 3-5 條 bullets
  const bullets: string[] = []

  for (const source of sources.slice(0, 5)) {
    // 從內容中提取第一句話作為要點
    const firstSentence = source.content.split(/[。！？.!?]/)[0].trim()
    if (firstSentence && firstSentence.length > 10) {
      bullets.push(firstSentence.slice(0, 100))
    }
  }

  // 如果沒有足夠的 bullets，添加一些基本資訊
  if (bullets.length === 0 && sources.length > 0) {
    bullets.push(`找到 ${sources.length} 個相關資料來源`)
    bullets.push('請參考下方引用來源以獲取更多資訊')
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
