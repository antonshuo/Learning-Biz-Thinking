import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { findCompanyWebsite } from '@/lib/google-search'

export const runtime = 'nodejs'

/**
 * POST /api/companies
 * 動態建立新公司記錄
 * 如果公司已存在（相同名稱），返回現有記錄
 * 自動使用 Google CSE 查找官網
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, website, description } = body

    if (!name) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }

    const supabase = createServiceClient()

    // 1. 檢查公司是否已存在（不區分大小寫）
    const { data: existing, error: searchError } = await supabase
      .from('companies')
      .select('*')
      .ilike('name', name)
      .limit(1)

    if (searchError) {
      console.error('Error searching for company:', searchError)
      throw searchError
    }

    // 如果已存在，直接返回
    if (existing && existing.length > 0) {
      console.log(`[API] Company already exists: ${name}`)
      return NextResponse.json({
        company: existing[0],
        isNew: false,
      })
    }

    // 2. 如果沒有提供 website，自動查找
    let companyWebsite = website
    if (!companyWebsite) {
      console.log(`[API] Auto-searching website for: ${name}`)
      companyWebsite = await findCompanyWebsite(name)
    }

    // 3. 建立新公司記錄
    const newCompany = {
      name: name.trim(),
      website: companyWebsite,
      description: description || `${name} - 使用者自行新增`,
      yc_batch: 'Non-YC',
      founded_year: null,
      location: null,
      industry: null,
      created_at: new Date().toISOString(),
    }

    const { data: created, error: insertError } = await supabase
      .from('companies')
      .insert(newCompany)
      .select()
      .single()

    if (insertError) {
      console.error('Error creating company:', insertError)
      throw insertError
    }

    console.log(`[API] Created new company: ${name} (ID: ${created.id}, Website: ${companyWebsite})`)

    return NextResponse.json({
      company: created,
      isNew: true,
    }, { status: 201 })

  } catch (error) {
    console.error('Company creation error:', error)
    return NextResponse.json(
      {
        error: 'Failed to create company',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}
