export interface Company {
  id: string
  name: string
  description: string | null
  website: string | null
  industry: string | null
  foundedYear: number | null
  location: string | null
  employeeCount: string | null
  fundingStage: string | null
  totalFunding: number | null
  lastFundingDate: Date | null
  yc_batch: string | null
  logo_url: string | null
  createdAt: Date
  updatedAt: Date
}

export interface CompanySearchParams {
  query?: string
  industry?: string
  fundingStage?: string
  limit?: number
  offset?: number
}