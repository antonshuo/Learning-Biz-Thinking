import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { normalizeBoard } from '@/lib/normalizers'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { companyId, title, description } = body

    // Use service client to bypass RLS (for demo)
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('boards')
      .insert({
        company_id: companyId || null,
        title: title || '新白板',
        description: description || '',
        user_id: null, // No user required for demo
      })
      .select()
      .single()

    if (error) {
      console.error('Create board error details:', error)
      throw error
    }

    return NextResponse.json(normalizeBoard(data), { status: 201 })
  } catch (error) {
    console.error('Create board error:', error)
    return NextResponse.json(
      { error: 'Failed to create board', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
