export interface IndustryCategory {
  id: string
  name: string
  icon: string
  description: string
  keywords: string[] // 用於匹配資料庫中的 industry 欄位
}

export const INDUSTRY_CATEGORIES: IndustryCategory[] = [
  {
    id: 'ai-ml',
    name: 'AI & 機器學習',
    icon: '🤖',
    description: '人工智慧、機器學習、深度學習相關新創',
    keywords: ['AI', 'Machine Learning', 'Deep Learning', 'Artificial Intelligence', 'ML', 'LLM', 'Computer Vision', 'NLP', 'Natural Language Processing'],
  },
  {
    id: 'fintech',
    name: '金融科技',
    icon: '💰',
    description: '數位支付、區塊鏈、加密貨幣、金融服務',
    keywords: ['Fintech', 'Blockchain', 'Crypto', 'Cryptocurrency', 'Digital Banking', 'Payment', 'Finance', 'DeFi', 'Banking'],
  },
  {
    id: 'healthtech',
    name: '健康科技',
    icon: '⚕️',
    description: '數位醫療、生技、健康管理、遠距醫療',
    keywords: ['Healthcare', 'Health', 'Medical', 'Biotech', 'Digital Health', 'Telemedicine', 'Wellness', 'Pharmaceuticals'],
  },
  {
    id: 'edtech',
    name: '教育科技',
    icon: '📚',
    description: '線上學習、教育平台、培訓技術',
    keywords: ['Education', 'EdTech', 'E-learning', 'Online Learning', 'Training', 'Educational Technology'],
  },
  {
    id: 'saas',
    name: 'SaaS & 企業軟體',
    icon: '☁️',
    description: '雲端服務、企業軟體、生產力工具',
    keywords: ['SaaS', 'Enterprise Software', 'B2B', 'Cloud', 'Productivity', 'Business Software', 'Collaboration'],
  },
  {
    id: 'ecommerce',
    name: '電商 & 零售',
    icon: '🛒',
    description: '電子商務、零售科技、D2C 品牌',
    keywords: ['E-commerce', 'Retail', 'Marketplace', 'D2C', 'Shopping', 'Consumer', 'Commerce'],
  },
  {
    id: 'devtools',
    name: '開發者工具',
    icon: '⚙️',
    description: '開發工具、API 服務、基礎設施',
    keywords: ['Developer Tools', 'DevOps', 'Infrastructure', 'API', 'Platform', 'Engineering', 'DevTools'],
  },
  {
    id: 'climate',
    name: '氣候科技',
    icon: '🌱',
    description: '永續發展、清潔能源、碳管理',
    keywords: ['Climate', 'Sustainability', 'Clean Energy', 'Green Tech', 'Carbon', 'Renewable Energy', 'Environmental'],
  },
  {
    id: 'mobility',
    name: '移動 & 物流',
    icon: '🚗',
    description: '交通運輸、物流配送、自動駕駛',
    keywords: ['Transportation', 'Logistics', 'Mobility', 'Delivery', 'Autonomous', 'Supply Chain', 'Shipping'],
  },
  {
    id: 'proptech',
    name: '房地產科技',
    icon: '🏠',
    description: '智慧房地產、租賃管理、建築科技',
    keywords: ['Real Estate', 'PropTech', 'Property', 'Construction', 'Housing', 'Rental'],
  },
  {
    id: 'foodtech',
    name: '食品科技',
    icon: '🍔',
    description: '食品配送、農業科技、餐飲服務',
    keywords: ['Food', 'FoodTech', 'Agriculture', 'Delivery', 'Restaurant', 'AgTech', 'Farming'],
  },
  {
    id: 'media',
    name: '媒體 & 娛樂',
    icon: '🎬',
    description: '串流服務、遊戲、社群媒體、內容創作',
    keywords: ['Media', 'Entertainment', 'Gaming', 'Social', 'Content', 'Streaming', 'Video', 'Creator Economy'],
  },
]

// 根據關鍵字找出對應的產業分類
export function findIndustryCategory(industryText: string | null): IndustryCategory | null {
  if (!industryText) return null

  const lowerText = industryText.toLowerCase()

  for (const category of INDUSTRY_CATEGORIES) {
    for (const keyword of category.keywords) {
      if (lowerText.includes(keyword.toLowerCase())) {
        return category
      }
    }
  }

  return null
}

// 根據分類 ID 取得該分類的所有關鍵字（用於搜尋）
export function getIndustryKeywords(categoryId: string): string[] {
  const category = INDUSTRY_CATEGORIES.find(c => c.id === categoryId)
  return category?.keywords || []
}
