// 來源處理：去重、排序、過濾
import type { ResearchSource, CompanyBasicInfo } from './types'

/**
 * 來源排序優先級
 */
const SOURCE_PRIORITY: Record<string, number> = {
  official: 4,
  wikipedia: 3,
  yc: 2,
  news: 1,
  other: 0,
}

/**
 * 對來源進行去重和排序
 * 1. 以 domain 去重
 * 2. 按優先級排序：官方 > wiki > YC > 新聞
 * 3. 過濾掉內容太短的來源（< 100 字）
 * 4. Domain 驗證：過濾掉不相關公司的來源
 */
export function deduplicateAndRankSources(
  sources: ResearchSource[],
  companyInfo?: CompanyBasicInfo
): ResearchSource[] {
  // 1. 過濾內容太短的來源
  let validSources = sources.filter((s) => s.content.length >= 100)

  // 2. Domain 驗證：如果提供公司資訊，過濾掉不相關的來源
  if (companyInfo) {
    validSources = validSources.filter((source) => {
      return isSourceRelevantToCompany(source, companyInfo)
    })
  }

  // 3. 以 domain 去重（保留第一個）
  const seenDomains = new Set<string>()
  const uniqueSources: ResearchSource[] = []

  for (const source of validSources) {
    const domain = extractDomain(source.url)

    if (!seenDomains.has(domain)) {
      seenDomains.add(domain)
      uniqueSources.push(source)
    }
  }

  // 4. 按優先級和可信度排序
  uniqueSources.sort((a, b) => {
    const priorityDiff = SOURCE_PRIORITY[b.sourceType] - SOURCE_PRIORITY[a.sourceType]
    if (priorityDiff !== 0) return priorityDiff

    return b.credibilityScore - a.credibilityScore
  })

  return uniqueSources
}

/**
 * 檢查來源是否與公司相關
 * 驗證邏輯：
 * 1. 如果是官網來源，必須 domain 完全匹配
 * 2. 如果是 Wikipedia，檢查標題/內容是否包含公司名稱
 * 3. 其他來源，檢查標題/內容關鍵字
 */
function isSourceRelevantToCompany(source: ResearchSource, companyInfo: CompanyBasicInfo): boolean {
  const companyName = companyInfo.name.toLowerCase()
  const sourceDomain = extractDomain(source.url)

  // 1. 官網來源：嚴格 domain 匹配
  if (source.sourceType === 'official' && companyInfo.website) {
    const expectedDomain = extractDomain(companyInfo.website)
    const isMatch = sourceDomain === expectedDomain || sourceDomain.endsWith(`.${expectedDomain}`)

    if (!isMatch) {
      console.log(`[domain-guard] Rejected official source: ${sourceDomain} != ${expectedDomain}`)
    }

    return isMatch
  }

  // 2. Wikipedia：檢查標題是否包含公司名稱
  if (source.sourceType === 'wikipedia') {
    const titleLower = source.title.toLowerCase()
    const contentLower = source.content.toLowerCase()
    const isMatch = titleLower.includes(companyName) || contentLower.includes(companyName)

    if (!isMatch) {
      console.log(`[domain-guard] Rejected Wikipedia: title="${source.title}" does not match "${companyInfo.name}"`)
    }

    return isMatch
  }

  // 3. 其他來源：基本名稱檢查
  const titleLower = source.title.toLowerCase()
  const contentLower = source.content.slice(0, 500).toLowerCase()

  return titleLower.includes(companyName) || contentLower.includes(companyName)
}

/**
 * 檢查是否有足夠的來源進行分析
 * 至少需要 1 個來源（暫時降低門檻）
 */
export function hasEnoughSources(sources: ResearchSource[]): boolean {
  return sources.length >= 1
}

/**
 * 從 URL 提取 domain
 */
function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url)
    return urlObj.hostname
  } catch {
    return url
  }
}

/**
 * 生成引用資訊
 */
export function generateCitations(sources: ResearchSource[]) {
  return sources.map((source) => ({
    title: source.title,
    url: source.url,
    sourceType: source.sourceType,
  }))
}
