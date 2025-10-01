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
  if (process.env.GEMINI_API_KEY) {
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
    return await callGemini(question, sources, companyName)
  } catch (error) {
    console.error('[llm] error provider=gemini', error)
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
  // 讀取環境變數
  const apiKey = process.env.GEMINI_API_KEY
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp'

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not configured')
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
          temperature: 0.2,
          maxOutputTokens: 1000,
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

      console.error(`[llm] error provider=gemini model=${currentModel} code=${statusCode} msg=${errorMsg}`)

      // 如果是最後一個模型，則回退到 citations-only
      if (i === modelsToTry.length - 1) {
        console.log('[llm] All models failed, falling back to citations-only mode')
        return createCitationsOnlyResponse(sources, 'AI 總結失敗，已回退至基本模式')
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
      return `[來源 ${index + 1}] ${source.title}\nURL: ${source.url}\n內容：${source.content.slice(0, 1500)}\n`
    })
    .join('\n---\n\n')

  return `你是一位嚴謹的研究分析師。你的任務是基於提供的來源資料回答問題。

**嚴格規則**：
1. 只能根據提供的 [來源] 資料生成答案
2. 不得編造、推測或使用外部知識
3. 如果來源資料不足以回答問題，明確說明「資料不足」
4. 必須使用繁體中文回答
5. 回答格式必須是 JSON

**輸出格式**：
{
  "answer": "簡潔的答案（2-3 句話）",
  "bullets": ["關鍵要點 1", "關鍵要點 2", "關鍵要點 3"],
  "confidence": 0.75,
  "gaps": ["資料缺口 1", "資料缺口 2"]
}

confidence 計算規則：
- 2+ 個獨立來源：0.75-0.90
- 1 個來源：0.50-0.70
- 資料不完整：< 0.50

公司：${companyName}
問題：${question}

提供的來源資料：
${sourceTexts}

請根據以上來源回答問題，輸出純 JSON 格式（不要包含 markdown 代碼塊標記）。`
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
