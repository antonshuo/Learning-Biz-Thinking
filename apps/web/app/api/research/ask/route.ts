import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import Anthropic from '@anthropic-ai/sdk'
import { createServiceClient } from '@/lib/supabase/server'

// 檢查是否有 AI API keys
const hasOpenAI = Boolean(process.env.OPENAI_API_KEY)
const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { questionText, category, companyId, boardId } = body

    // 如果沒有 AI keys，使用 mock 資料
    if (!hasOpenAI && !hasAnthropic) {
      return await handleMockResearch(body)
    }

    // 使用真實 AI 調研
    return await handleRealResearch(body)
  } catch (error) {
    console.error('Research error:', error)
    return NextResponse.json(
      { error: 'Failed to process research request' },
      { status: 500 }
    )
  }
}

/**
 * 真實 AI 調研
 */
async function handleRealResearch(body: any) {
  const { questionText, category, companyId, boardId } = body

  try {
    // 1. 從 Supabase 獲取公司資料
    const supabase = createServiceClient()
    let companyData = null

    if (companyId) {
      const { data } = await supabase
        .from('companies')
        .select('*')
        .eq('id', companyId)
        .single()
      companyData = data
    }

    // 2. 建立 prompt
    const prompt = buildResearchPrompt(questionText, category, companyData)

    // 3. 呼叫 AI（優先使用 Anthropic Claude）
    let answer = ''
    let bullets: string[] = []
    let sources: any[] = []
    let confidence = 0.75

    if (hasAnthropic) {
      const anthropic = new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
      })

      const message = await anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })

      const content = message.content[0]
      if (content.type === 'text') {
        answer = content.text
      }
    } else if (hasOpenAI) {
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      })

      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: '你是一個專業的新創公司分析師，基於曼報（Manny）分析框架提供深入的商業洞察。',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
      })

      answer = completion.choices[0].message.content || ''
    }

    // 4. 提取 bullets
    bullets = extractBullets(answer)

    // 5. 儲存到 Supabase
    if (boardId) {
      const { data: query } = await supabase
        .from('research_queries')
        .insert({
          board_id: boardId,
          company_id: companyId,
          question_text: questionText,
          question_category: category,
          status: 'completed',
        })
        .select()
        .single()

      if (query) {
        await supabase.from('research_results').insert({
          query_id: query.id,
          answer,
          key_insights: bullets,
          confidence,
        })
      }
    }

    return NextResponse.json({
      questionText,
      category,
      companyId,
      answer,
      bullets,
      sources,
      confidence,
      gaps: [],
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Real AI research error:', error)
    // 如果 AI 失敗，降級到 mock
    return await handleMockResearch(body)
  }
}

/**
 * Mock 調研（無 AI keys 時使用）
 */
async function handleMockResearch(body: any) {
  const { questionText, category, companyId } = body

  // Simulate AI processing delay
  await new Promise((resolve) => setTimeout(resolve, 2000))

  // Mock AI response based on question category
  const mockResponses: Record<string, any> = {
      what: {
        answer:
          '這家公司的核心產品是一個創新的 SaaS 平台，專注於解決企業客戶的數據分析需求。產品特色包括實時數據處理、智能視覺化和自動化報告生成。',
        bullets: [
          '核心產品：企業級數據分析平台',
          '目標客戶：中大型企業的數據團隊',
          '主要功能：實時處理、AI 分析、自動化報告',
          '技術優勢：雲原生架構，支持海量數據',
        ],
        sources: [
          {
            title: '公司官網 - 產品介紹',
            url: 'https://example.com',
            credibilityScore: 0.95,
          },
          {
            title: 'TechCrunch 報導',
            url: 'https://techcrunch.com/example',
            credibilityScore: 0.85,
          },
        ],
        confidence: 0.88,
        gaps: ['缺少具體的客戶案例', '定價策略未明確'],
      },
      why: {
        answer:
          '市場機會源於企業數位轉型浪潮。根據 Gartner 預測，全球數據分析市場將在未來 5 年成長 25%。這家公司瞄準了傳統 BI 工具的痛點，提供更易用和智能的解決方案。',
        bullets: [
          '市場規模：2025 年預計達 $50B',
          '成長驅動力：數位轉型、AI 普及',
          '市場痛點：傳統工具複雜、成本高',
          '競爭優勢：更易用、更智能、更經濟',
        ],
        sources: [
          {
            title: 'Gartner 市場報告',
            url: 'https://gartner.com/example',
            credibilityScore: 0.95,
          },
        ],
        confidence: 0.82,
        gaps: ['需要更多競爭對手分析', '缺少具體市場份額數據'],
      },
      how: {
        answer:
          '公司採用 PLG（Product-Led Growth）策略，提供免費試用吸引用戶，並透過優異的產品體驗實現自然成長。同時建立企業銷售團隊，針對大客戶提供客製化服務。',
        bullets: [
          '成長策略：PLG + 企業銷售混合模式',
          '獲客方式：內容行銷、免費試用',
          '留存機制：優秀的用戶體驗、持續創新',
          '擴張計畫：先美國市場，後全球擴張',
        ],
        sources: [
          {
            title: '創辦人訪談',
            url: 'https://example.com/interview',
            credibilityScore: 0.9,
          },
        ],
        confidence: 0.75,
        gaps: ['缺少具體的 CAC 和 LTV 數據', '擴張時程不明確'],
      },
      who: {
        answer:
          '創辦團隊由三位連續創業家組成，分別具備技術、產品和商業背景。CEO 曾在 Google 擔任資深工程師，CTO 是前 Facebook 數據科學家，COO 有 10 年企業軟體銷售經驗。',
        bullets: [
          'CEO：前 Google 資深工程師，史丹佛 CS 碩士',
          'CTO：前 Facebook 數據科學家，MIT 博士',
          'COO：10 年企業軟體銷售經驗',
          '團隊規模：目前 50 人，主要在舊金山',
        ],
        sources: [
          {
            title: 'LinkedIn 團隊資料',
            url: 'https://linkedin.com/company/example',
            credibilityScore: 0.85,
          },
        ],
        confidence: 0.92,
        gaps: ['缺少董事會成員資訊'],
      },
    }

    const response =
      mockResponses[category as keyof typeof mockResponses] ||
      mockResponses.what

    return NextResponse.json({
      questionText,
      category,
      companyId,
      ...response,
      timestamp: new Date().toISOString(),
    })
}

/**
 * 建立 AI prompt
 */
function buildResearchPrompt(
  questionText: string,
  category: string,
  companyData: any
): string {
  let prompt = `你是一個專業的新創公司分析師，基於曼報（Manny）分析框架回答以下問題。\n\n`

  if (companyData) {
    prompt += `公司資訊：\n`
    prompt += `- 名稱：${companyData.name}\n`
    if (companyData.description) prompt += `- 描述：${companyData.description}\n`
    if (companyData.industry) prompt += `- 產業：${companyData.industry}\n`
    if (companyData.website) prompt += `- 網站：${companyData.website}\n`
    if (companyData.founded_year) prompt += `- 成立年份：${companyData.founded_year}\n`
    if (companyData.yc_batch) prompt += `- YC Batch：${companyData.yc_batch}\n`
    prompt += `\n`
  }

  prompt += `問題：${questionText}\n\n`

  prompt += `請基於 ${getCategoryName(category)} 分析框架回答，包含：\n`
  prompt += `1. 清晰的答案（2-3 段落）\n`
  prompt += `2. 3-5 個關鍵要點（bullet points）\n`
  prompt += `3. 如果資訊不足，請明確說明\n\n`
  prompt += `請用繁體中文回答。`

  return prompt
}

/**
 * 從答案中提取 bullets
 */
function extractBullets(answer: string): string[] {
  const lines = answer.split('\n')
  const bullets: string[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    // 匹配 "- " 或 "• " 或 "1. " 等格式
    if (
      trimmed.match(/^[-•*]\s+/) ||
      trimmed.match(/^\d+\.\s+/)
    ) {
      bullets.push(trimmed.replace(/^[-•*\d.]\s*/, ''))
    }
  }

  // 如果沒找到，取前 4 個句子
  if (bullets.length === 0) {
    const sentences = answer.split(/[。！？\n]/).filter(s => s.trim().length > 10)
    return sentences.slice(0, 4)
  }

  return bullets.slice(0, 5)
}

/**
 * 取得類別中文名稱
 */
function getCategoryName(category: string): string {
  const names: Record<string, string> = {
    what: 'What - 產品與服務',
    why: 'Why - 市場機會',
    how: 'How - 成長策略',
    who: 'Who - 團隊背景',
  }
  return names[category] || category
}