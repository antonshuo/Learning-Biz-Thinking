import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { SEED_COMPANIES } from '@/lib/seed-companies'

/**
 * 種子資料 API - 用於填充初始公司數據
 * POST /api/seed/companies
 */
export async function POST(request: NextRequest) {
  try {
    // 檢查是否在生產環境（可選的安全措施）
    if (process.env.NODE_ENV === 'production') {
      // 你可以在這裡加入密鑰驗證
      const { password } = await request.json()
      if (password !== process.env.SEED_PASSWORD) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }

    const supabase = createServiceClient()

    // 檢查現有公司數量
    const { count: existingCount } = await supabase
      .from('companies')
      .select('*', { count: 'exact', head: true })

    console.log(`[seed] Existing companies: ${existingCount}`)

    // 檢查並插入種子數據
    const insertedCompanies = []
    const skippedCompanies = []

    for (const company of SEED_COMPANIES) {
      // 檢查公司是否已存在
      const { data: existing } = await supabase
        .from('companies')
        .select('name')
        .eq('name', company.name)
        .single()

      if (existing) {
        skippedCompanies.push(company.name)
        console.log(`[seed] Skipping existing company: ${company.name}`)
        continue
      }

      // 插入新公司
      const { data, error } = await supabase
        .from('companies')
        .insert({
          name: company.name,
          description: company.description,
          website: company.website,
          industry: company.industry,
          yc_batch: company.yc_batch,
          location: company.location,
          founded_year: company.founded_year,
        })
        .select()
        .single()

      if (error) {
        console.error(`[seed] Error inserting ${company.name}:`, error)
        continue
      }

      insertedCompanies.push(company.name)
      console.log(`[seed] Inserted company: ${company.name}`)
    }

    const data = insertedCompanies
    const error = null

    if (error) {
      console.error('[seed] Error inserting companies:', error)
      throw error
    }

    console.log(`[seed] Successfully inserted ${insertedCompanies.length} companies, skipped ${skippedCompanies.length}`)

    return NextResponse.json({
      success: true,
      message: `Successfully seeded ${insertedCompanies.length} companies, skipped ${skippedCompanies.length} existing`,
      existingCount,
      insertedCount: insertedCompanies.length,
      skippedCount: skippedCompanies.length,
      inserted: insertedCompanies,
      skipped: skippedCompanies,
    })
  } catch (error) {
    console.error('[seed] Seed companies error:', error)
    return NextResponse.json(
      {
        error: 'Failed to seed companies',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

/**
 * GET - 查看種子數據預覽
 */
export async function GET() {
  return NextResponse.json({
    totalCompanies: SEED_COMPANIES.length,
    companies: SEED_COMPANIES.map((c) => ({
      name: c.name,
      industry: c.industry,
      yc_batch: c.yc_batch,
    })),
    usage: 'POST to this endpoint to seed the database with these companies',
  })
}
