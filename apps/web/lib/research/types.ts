// 研究檢索系統的型別定義

export interface ResearchSource {
  title: string
  url: string
  content: string
  sourceType: 'official' | 'wikipedia' | 'yc' | 'news' | 'other'
  credibilityScore: number
  extractedAt: Date
}

export interface CompanyBasicInfo {
  id: string
  name: string
  website?: string
  ycBatch?: string
  description?: string
}

export interface GroundedAnswer {
  answer: string
  bullets: string[]
  confidence: number
  citations: {
    title: string
    url: string
    sourceType: string
  }[]
  gaps: string[]
  hasEnoughSources: boolean
}
