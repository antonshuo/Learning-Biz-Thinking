// 抓取公司官網內容
import type { ResearchSource } from '../types'

/**
 * 抓取公司官網首頁和 /about 頁面
 * 使用簡單的 text extraction，避免複雜的 DOM 解析
 */
export async function fetchOfficialSite(
  websiteUrl: string,
  companyName: string
): Promise<ResearchSource[]> {
  const sources: ResearchSource[] = []

  if (!websiteUrl) {
    return sources
  }

  const urlsToFetch = [
    websiteUrl,
    `${websiteUrl}/about`,
    `${websiteUrl}/about-us`,
  ]

  for (const url of urlsToFetch) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ResearchBot/1.0)',
        },
        signal: AbortSignal.timeout(10000), // 10 秒超時
      })

      if (!response.ok) continue

      const html = await response.text()

      // 簡單提取文字內容（移除 HTML 標籤）
      const text = extractTextFromHTML(html)

      // 限制最多 3000 字
      const truncatedText = text.slice(0, 3000)

      if (truncatedText.length > 100) {
        sources.push({
          title: `${companyName} Official Website`,
          url,
          content: truncatedText,
          sourceType: 'official',
          credibilityScore: 0.95,
          extractedAt: new Date(),
        })

        // 只取第一個成功的頁面
        break
      }
    } catch (error) {
      console.error(`Failed to fetch ${url}:`, error)
      continue
    }
  }

  return sources
}

/**
 * 簡單的 HTML 轉文字
 * 移除 script、style、HTML 標籤
 */
function extractTextFromHTML(html: string): string {
  // 移除 script 和 style 標籤
  let text = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
  text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')

  // 移除所有 HTML 標籤
  text = text.replace(/<[^>]+>/g, ' ')

  // 移除多餘空白
  text = text.replace(/\s+/g, ' ').trim()

  // 解碼 HTML entities
  text = text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")

  return text
}
