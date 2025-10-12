import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { normalizeCompany } from '@/lib/normalizers'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const q = searchParams.get('q') || searchParams.get('query') || ''
    const industry = searchParams.get('industry')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const supabase = createServiceClient()

    // 基礎查詢
    let query = supabase
      .from('companies')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })

    // 搜尋過濾
    if (q) {
      query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`)
    }

    // 產業過濾 - 支援多個關鍵字（用逗號分隔）
    if (industry) {
      const keywords = industry.split(',').map(k => k.trim()).filter(Boolean)
      if (keywords.length > 0) {
        // 構建 OR 查詢：industry 或 description 包含任一關鍵字
        const orConditions = keywords
          .map(keyword => `industry.ilike.%${keyword}%,description.ilike.%${keyword}%`)
          .join(',')
        query = query.or(orConditions)
      }
    }

    // 分頁
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      console.error('Supabase query error:', error)
      throw error
    }

    // 轉換為 camelCase
    const companies = (data || []).map(normalizeCompany)

    return NextResponse.json({
      data: companies,
      pagination: {
        total: count || 0,
        limit,
        offset,
        hasMore: (offset + limit) < (count || 0),
      },
    })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Failed to search companies' },
      { status: 500 }
    )
  }
}