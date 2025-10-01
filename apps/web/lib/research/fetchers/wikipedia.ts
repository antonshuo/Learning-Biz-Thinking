// 抓取 Wikipedia 內容
import type { ResearchSource } from '../types'

/**
 * 使用 Wikipedia API 抓取公司相關資訊
 * 包含 infobox 和 lead 段落
 */
export async function fetchWikipedia(companyName: string): Promise<ResearchSource | null> {
  try {
    // 1. 搜尋條目
    const searchUrl = `https://en.wikipedia.org/w/api.php?` +
      new URLSearchParams({
        action: 'query',
        list: 'search',
        srsearch: companyName,
        format: 'json',
        origin: '*',
      })

    const searchResponse = await fetch(searchUrl, {
      signal: AbortSignal.timeout(10000),
    })

    if (!searchResponse.ok) return null

    const searchData = await searchResponse.json()

    if (!searchData.query?.search?.[0]) {
      return null
    }

    const pageTitle = searchData.query.search[0].title

    // 2. 取得頁面內容
    const contentUrl = `https://en.wikipedia.org/w/api.php?` +
      new URLSearchParams({
        action: 'query',
        prop: 'extracts|info',
        exintro: 'true', // 只取 lead 段落
        explaintext: 'true', // 純文字
        titles: pageTitle,
        format: 'json',
        origin: '*',
        inprop: 'url',
      })

    const contentResponse = await fetch(contentUrl, {
      signal: AbortSignal.timeout(10000),
    })

    if (!contentResponse.ok) return null

    const contentData = await contentResponse.json()
    const pages = contentData.query?.pages

    if (!pages) return null

    const pageId = Object.keys(pages)[0]
    const page = pages[pageId]

    if (!page.extract) return null

    // 限制最多 2000 字
    const extract = page.extract.slice(0, 2000)
    const url = page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle)}`

    return {
      title: `Wikipedia: ${pageTitle}`,
      url,
      content: extract,
      sourceType: 'wikipedia',
      credibilityScore: 0.85,
      extractedAt: new Date(),
    }
  } catch (error) {
    console.error('Wikipedia fetch failed:', error)
    return null
  }
}
