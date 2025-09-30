import type { Company } from '@/types'

/**
 * Convert snake_case DB row to camelCase TypeScript object
 */
export function normalizeCompany(row: any): Company {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    website: row.website,
    industry: row.industry,
    foundedYear: row.founded_year,
    location: row.location,
    employeeCount: row.employee_count,
    fundingStage: row.funding_stage,
    totalFunding: row.total_funding,
    lastFundingDate: row.last_funding_date ? new Date(row.last_funding_date) : null,
    yc_batch: row.yc_batch,
    logo_url: row.logo_url,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

export function normalizeCard(row: any): any {
  return {
    id: row.id,
    boardId: row.board_id,
    cardType: row.card_type,
    title: row.title,
    content: typeof row.content === 'string' ? JSON.parse(row.content) : row.content,
    positionX: row.position_x,
    positionY: row.position_y,
    width: row.width,
    height: row.height,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

export function normalizeBoard(row: any): any {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}