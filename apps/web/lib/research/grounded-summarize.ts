// Grounded AI 總結：嚴格基於來源生成回答
import OpenAI from 'openai'
import Anthropic from '@anthropic-ai/sdk'
import { GoogleGenerativeAI } from '@google/generative-ai'
import type { ResearchSource, GroundedAnswer } from './types'
import { generateCitations, hasEnoughSources } from './source-processor'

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

  // 如果來源不足，返回缺乏資料的回答
  if (!enoughSources || sources.length === 0) {
    return {
      answer: '目前缺乏可信來源來回答此問題。',
      bullets: [
        '無法找到公司官網資料',
        '維基百科無相關條目',
        '缺乏其他可信來源',
      ],
      confidence: 0.1,
      citations: generateCitations(sources),
      gaps: [
        '需要更多官方資料',
        '建議直接訪問公司官網',
        '可嘗試其他搜尋引擎',
      ],
      hasEnoughSources: false,
    }
  }

  // 構建 prompt
  const sourceTexts = sources
    .map((source, index) => {
      return `[來源 ${index + 1}] ${source.title}\nURL: ${source.url}\n內容：${source.content.slice(0, 1500)}\n`
    })
    .join('\n---\n\n')

  const systemPrompt = `你是一位嚴謹的研究分析師。你的任務是基於提供的來源資料回答問題。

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
- 資料不完整：< 0.50`

  const userPrompt = `公司：${companyName}
問題：${question}

提供的來源資料：
${sourceTexts}

請根據以上來源回答問題，輸出 JSON 格式。`

  try {
    // 嘗試使用 Anthropic Claude
    if (process.env.ANTHROPIC_API_KEY) {
      return await callAnthropic(systemPrompt, userPrompt, sources)
    }

    // 否則使用 OpenAI
    if (process.env.OPENAI_API_KEY) {
      return await callOpenAI(systemPrompt, userPrompt, sources)
    }

    // 否則使用 Google Gemini
    if (process.env.GOOGLE_API_KEY) {
      return await callGemini(systemPrompt, userPrompt, sources)
    }

    // 無 API key
    throw new Error('No AI API key configured')
  } catch (error) {
    console.error('Grounded summarize failed:', error)

    // 降級：返回基本資訊
    return {
      answer: `根據 ${sources.length} 個來源，我們找到了關於 ${companyName} 的部分資訊，但無法進行完整分析。`,
      bullets: sources.slice(0, 3).map((s) => s.title),
      confidence: 0.3,
      citations: generateCitations(sources),
      gaps: ['AI 分析服務暫時無法使用', '請稍後再試'],
      hasEnoughSources: enoughSources,
    }
  }
}

async function callAnthropic(
  systemPrompt: string,
  userPrompt: string,
  sources: ResearchSource[]
): Promise<GroundedAnswer> {
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY!,
  })

  const message = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 2000,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: userPrompt,
      },
    ],
  })

  const content = message.content[0]
  if (content.type !== 'text') {
    throw new Error('Unexpected response type')
  }

  const jsonMatch = content.text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('No JSON found in response')
  }

  const parsed = JSON.parse(jsonMatch[0])

  return {
    answer: parsed.answer,
    bullets: parsed.bullets || [],
    confidence: parsed.confidence || 0.5,
    citations: generateCitations(sources),
    gaps: parsed.gaps || [],
    hasEnoughSources: hasEnoughSources(sources),
  }
}

async function callOpenAI(
  systemPrompt: string,
  userPrompt: string,
  sources: ResearchSource[]
): Promise<GroundedAnswer> {
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY!,
  })

  const completion = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    max_tokens: 2000,
  })

  const content = completion.choices[0].message.content
  if (!content) {
    throw new Error('Empty response from OpenAI')
  }

  const parsed = JSON.parse(content)

  return {
    answer: parsed.answer,
    bullets: parsed.bullets || [],
    confidence: parsed.confidence || 0.5,
    citations: generateCitations(sources),
    gaps: parsed.gaps || [],
    hasEnoughSources: hasEnoughSources(sources),
  }
}

async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  sources: ResearchSource[]
): Promise<GroundedAnswer> {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!)
  const model = genAI.getGenerativeModel({
    model: 'gemini-pro',
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 2048,
    },
  })

  const combinedPrompt = `${systemPrompt}\n\n${userPrompt}\n\n請確保輸出純 JSON 格式，不要包含其他文字。`

  const result = await model.generateContent(combinedPrompt)
  const response = result.response
  const text = response.text()

  if (!text) {
    throw new Error('Empty response from Gemini')
  }

  // 嘗試提取 JSON（類似 Anthropic 的處理）
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  const jsonText = jsonMatch ? jsonMatch[0] : text

  const parsed = JSON.parse(jsonText)

  return {
    answer: parsed.answer,
    bullets: parsed.bullets || [],
    confidence: parsed.confidence || 0.5,
    citations: generateCitations(sources),
    gaps: parsed.gaps || [],
    hasEnoughSources: hasEnoughSources(sources),
  }
}
