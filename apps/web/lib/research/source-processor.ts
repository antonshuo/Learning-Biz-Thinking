// 來源處理：去重、排序、過濾
import type { ResearchSource } from './types'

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
 */
export function deduplicateAndRankSources(sources: ResearchSource[]): ResearchSource[] {
  // 1. 過濾內容太短的來源
  const validSources = sources.filter((s) => s.content.length >= 100)

  // 2. 以 domain 去重（保留第一個）
  const seenDomains = new Set<string>()
  const uniqueSources: ResearchSource[] = []

  for (const source of validSources) {
    const domain = extractDomain(source.url)

    if (!seenDomains.has(domain)) {
      seenDomains.add(domain)
      uniqueSources.push(source)
    }
  }

  // 3. 按優先級和可信度排序
  uniqueSources.sort((a, b) => {
    const priorityDiff = SOURCE_PRIORITY[b.sourceType] - SOURCE_PRIORITY[a.sourceType]
    if (priorityDiff !== 0) return priorityDiff

    return b.credibilityScore - a.credibilityScore
  })

  return uniqueSources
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
