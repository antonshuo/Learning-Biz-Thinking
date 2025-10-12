// Research API - Grounded Mode（基於真實來源的調研）
import { NextRequest, NextResponse } from 'next/server'
import { conductResearch, shouldUseMock } from '@/lib/research'

// 使用 Node.js runtime 支援外部 API 呼叫
export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    // 診斷 log - 檢查環境變數（不印出金鑰本身）
    console.log('[research] env', {
      provider: process.env.LLM_PROVIDER,
      hasOA: !!process.env.OPENAI_API_KEY,
      hasAnth: !!process.env.ANTHROPIC_API_KEY,
      hasGem: !!process.env.GEMINI_API_KEY || !!process.env.GOOGLE_AI_API_KEY,
      model: process.env.GEMINI_MODEL,
      useMock: process.env.USE_MOCK_RESEARCH,
    })

    const body = await request.json()
    const { questionText, category, companyId, companyName, boardId } = body

    console.log('[research] Request params:', { questionText, category, companyId, companyName, boardId })

    if (!questionText) {
      return NextResponse.json({ error: 'questionText is required' }, { status: 400 })
    }

    // 檢查是否使用 mock 模式
    if (shouldUseMock()) {
      return await handleMockResearch(body)
    }

    // 真實檢索模式
    return await handleGroundedResearch(body)
  } catch (error) {
    console.error('Research API error:', error)
    return NextResponse.json(
      {
        error: 'Failed to process research request',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

/**
 * Grounded Mode：基於真實來源的研究
 */
async function handleGroundedResearch(body: any) {
  const { questionText, category, companyId, companyName: providedCompanyName } = body

  // 強制要求 companyId - 禁止使用 fallback
  if (!companyId) {
    console.error('[API] Research rejected: companyId is required')
    return NextResponse.json(
      {
        error: 'companyId is required',
        details: 'Cannot perform research without a valid company ID from database. Please create the company first.',
      },
      { status: 400 }
    )
  }

  const companyName = providedCompanyName || '未知公司'

  console.log(`[API] Starting grounded research for: ${companyName}`)
  console.log(`[API] Question: ${questionText}`)
  console.log(`[API] Company ID: ${companyId}`)
  console.log(`[API] Provided company name: ${providedCompanyName || 'none'}`)

  try {
    // 執行檢索管線
    const result = await conductResearch(companyId, companyName, questionText)

    // 返回結果
    return NextResponse.json({
      questionText,
      category: category || 'unknown',
      companyId,
      answer: result.answer,
      bullets: result.bullets,
      sources: result.citations,
      confidence: result.confidence,
      gaps: result.gaps,
      hasEnoughSources: result.hasEnoughSources,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[API] Grounded research failed:', error)

    // 降級回應
    return NextResponse.json({
      questionText,
      category: category || 'unknown',
      companyId,
      answer: '抱歉，目前無法完成調研。可能是網路問題或 API 配置錯誤。',
      bullets: ['請檢查網路連線', '確認 API keys 已正確設定', '稍後再試'],
      sources: [],
      confidence: 0.0,
      gaps: ['系統錯誤', '無法取得資料來源'],
      hasEnoughSources: false,
      timestamp: new Date().toISOString(),
    })
  }
}

/**
 * Mock 模式：用於測試
 */
async function handleMockResearch(body: any) {
  const { questionText, category } = body

  // 模擬 2 秒延遲
  await new Promise((resolve) => setTimeout(resolve, 2000))

  return NextResponse.json({
    questionText,
    category: category || 'what',
    companyId: null,
    answer: '這是 Mock 模式的測試回答。在真實模式下，系統會從官網、Wikipedia 等來源抓取資料後再生成答案。',
    bullets: [
      'Mock 模式：未進行真實檢索',
      '請設定 USE_MOCK_RESEARCH=false 啟用真實模式',
      '需要 OPENAI_API_KEY 或 ANTHROPIC_API_KEY',
    ],
    sources: [
      {
        title: 'Mock Source 1',
        url: 'https://example.com',
        sourceType: 'other',
      },
    ],
    confidence: 0.1,
    gaps: ['這是測試模式', '未進行真實調研'],
    hasEnoughSources: false,
    timestamp: new Date().toISOString(),
  })
}

/**
 * 從問題中提取公司名稱
 * 例如：「Airbnb 的核心產品是什麼？」-> "Airbnb"
 */
function extractCompanyName(question: string): string | null {
  const match = question.match(/^([A-Za-z0-9]+)\s*[的是有做]/)
  if (match) {
    return match[1]
  }

  // 嘗試匹配常見模式
  const patterns = [
    /關於\s*([A-Za-z0-9]+)/,
    /([A-Za-z0-9]+)\s*公司/,
    /([A-Za-z0-9]+)\s*的/,
  ]

  for (const pattern of patterns) {
    const match = question.match(pattern)
    if (match) {
      return match[1]
    }
  }

  return null
}
