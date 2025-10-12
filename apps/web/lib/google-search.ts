/**
 * Google Custom Search Engine (CSE) 整合
 * 用於自動查找公司官網
 */

interface GoogleSearchResult {
  title: string
  link: string
  snippet: string
}

interface GoogleSearchResponse {
  items?: GoogleSearchResult[]
}

/**
 * 使用 Google CSE 搜尋公司官網
 * @param companyName 公司名稱
 * @returns 官網 URL，找不到則返回 null
 */
export async function findCompanyWebsite(companyName: string): Promise<string | null> {
  // 支援多種環境變數命名方式
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY || process.env.GOOGLE_CSE_API_KEY || process.env.GOOGLE_AI_API_KEY
  const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID || process.env.GOOGLE_CSE_ID

  // 如果沒有配置 CSE，返回基於啟發式的猜測
  if (!apiKey || !searchEngineId) {
    console.log('[CSE] Google CSE not configured, using heuristic guess')
    return guessCompanyWebsite(companyName)
  }

  try {
    const query = `${companyName} official website`
    const url = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodeURIComponent(query)}&num=3`

    console.log(`[CSE] Searching for: ${companyName}`)

    const response = await fetch(url)

    // 檢查 API 錯誤
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.warn(`[CSE] API error ${response.status}:`, errorData)
      console.log('[CSE] Falling back to heuristic guess')
      return guessCompanyWebsite(companyName)
    }

    const data: GoogleSearchResponse = await response.json()

    // 檢查是否有錯誤訊息（即使 status code 是 200）
    if ('error' in data) {
      console.warn('[CSE] API returned error:', (data as any).error)
      console.log('[CSE] Falling back to heuristic guess')
      return guessCompanyWebsite(companyName)
    }

    if (!data.items || data.items.length === 0) {
      console.log(`[CSE] No results found for: ${companyName}`)
      return guessCompanyWebsite(companyName)
    }

    // 分析前 3 個結果，找出最可能的官網
    const website = selectBestWebsite(data.items, companyName)

    if (website) {
      console.log(`[CSE] Found website for ${companyName}: ${website}`)
      return website
    }

    return guessCompanyWebsite(companyName)
  } catch (error) {
    console.error('[CSE] Error searching for company website:', error)
    console.log('[CSE] Falling back to heuristic guess')
    return guessCompanyWebsite(companyName)
  }
}

/**
 * 從搜尋結果中選擇最佳官網
 */
function selectBestWebsite(results: GoogleSearchResult[], companyName: string): string | null {
  const companyNameLower = companyName.toLowerCase().replace(/\s+/g, '')

  for (const result of results) {
    const domain = extractDomain(result.link)
    const domainLower = domain.toLowerCase().replace(/\s+/g, '')

    // 檢查 domain 是否包含公司名稱
    if (domainLower.includes(companyNameLower) || companyNameLower.includes(domainLower)) {
      return result.link
    }

    // 檢查標題是否包含 "official" 或公司名稱
    const titleLower = result.title.toLowerCase()
    if (titleLower.includes('official') && titleLower.includes(companyNameLower)) {
      return result.link
    }
  }

  // 如果沒有明確匹配，返回第一個結果
  return results[0]?.link || null
}

/**
 * 從 URL 提取 domain
 */
function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url)
    return urlObj.hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/**
 * 基於啟發式規則猜測公司官網
 * 這是 CSE 不可用時的備選方案
 */
function guessCompanyWebsite(companyName: string): string {
  // 移除空格和特殊字元
  const clean = companyName
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^a-z0-9]/g, '')

  // 常見公司網站模式
  const patterns = [
    `https://${clean}.com`,
    `https://www.${clean}.com`,
    `https://${clean}.ai`,
    `https://${clean}.io`,
  ]

  console.log(`[CSE] Guessing website for ${companyName}: ${patterns[0]}`)

  // 返回最常見的 .com
  return patterns[0]
}

/**
 * 驗證 URL 是否可訪問
 */
export async function validateWebsite(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(5000), // 5秒超時
    })
    return response.ok
  } catch {
    return false
  }
}
