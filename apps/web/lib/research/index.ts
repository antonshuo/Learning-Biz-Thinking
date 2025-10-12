// 主檢索管線：整合所有 fetchers 和 AI 總結
import { createServiceClient } from '../supabase/server'
import { fetchOfficialSite } from './fetchers/official-site'
import { fetchWikipedia } from './fetchers/wikipedia'
import { deduplicateAndRankSources } from './source-processor'
import { groundedSummarize } from './grounded-summarize'
import type { CompanyBasicInfo, GroundedAnswer, ResearchSource } from './types'

/**
 * 主檢索管線
 * 1. DB-first：從 Supabase 取公司基本資料
 * 2. 並行抓取多個來源（官網、Wikipedia）
 * 3. 去重和排序
 * 4. Grounded AI 總結
 */
export async function conductResearch(
  companyId: string | null,
  companyName: string,
  question: string
): Promise<GroundedAnswer> {
  console.log(`[Research] Starting research for ${companyName}`)

  // 1. 從資料庫取公司資料（強制要求 companyId）
  if (!companyId) {
    throw new Error('companyId is required for research. Cannot proceed without database record.')
  }

  const companyInfo = await getCompanyFromDB(companyId)
  console.log(`[Research] Company info:`, companyInfo)

  // 2. 並行抓取多個來源
  const sourcesPromises: Promise<ResearchSource[]>[] = []

  // 官網
  if (companyInfo.website) {
    sourcesPromises.push(
      fetchOfficialSite(companyInfo.website, companyInfo.name).catch((err) => {
        console.error('[Research] Official site fetch failed:', err)
        return []
      })
    )
  }

  // Wikipedia
  sourcesPromises.push(
    fetchWikipedia(companyInfo.name)
      .then((source) => (source ? [source] : []))
      .catch((err) => {
        console.error('[Research] Wikipedia fetch failed:', err)
        return []
      })
  )

  // 等待所有來源
  const sourceArrays = await Promise.all(sourcesPromises)
  const allSources = sourceArrays.flat()

  console.log(`[Research] Collected ${allSources.length} raw sources`)

  // 3. 去重和排序（含 domain 驗證）
  const rankedSources = deduplicateAndRankSources(allSources, companyInfo)

  console.log(`[Research] After dedup & domain guard: ${rankedSources.length} unique sources`)

  // 4. Grounded AI 總結
  const answer = await groundedSummarize(question, rankedSources, companyInfo.name)

  console.log(`[Research] Generated answer with confidence ${answer.confidence}`)

  return answer
}

/**
 * 從資料庫取公司基本資料
 */
async function getCompanyFromDB(companyId: string): Promise<CompanyBasicInfo> {
  try {
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('companies')
      .select('id, name, website, yc_batch, description')
      .eq('id', companyId)
      .single()

    if (error) throw error

    return {
      id: data.id,
      name: data.name,
      website: data.website || undefined,
      ycBatch: data.yc_batch || undefined,
      description: data.description || undefined,
    }
  } catch (error) {
    console.error('Failed to fetch company from DB:', error)
    throw error
  }
}

/**
 * 檢查是否啟用 mock 模式
 */
export function shouldUseMock(): boolean {
  if (process.env.USE_MOCK_RESEARCH === 'true') return true

  const hasOpenAI = !!process.env.OPENAI_API_KEY
  const hasAnthropic = !!process.env.ANTHROPIC_API_KEY
  const hasGemini = !!process.env.GEMINI_API_KEY || !!process.env.GOOGLE_AI_API_KEY

  return !(hasOpenAI || hasAnthropic || hasGemini)
}
