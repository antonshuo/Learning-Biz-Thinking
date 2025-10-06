import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

// POST /api/boards/{id}/edges - 創建連線
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createServiceClient()
    const body = await request.json()
    const { source, target, label } = body

    const { data, error } = await supabase
      .from('edges')
      .insert({
        board_id: params.id,
        source_id: source,
        target_id: target,
        label: label || null
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('Create edge error:', error)
    return NextResponse.json(
      { error: 'Failed to create edge' },
      { status: 500 }
    )
  }
}

// DELETE /api/boards/{id}/edges?edgeId={edgeId} - 刪除連線
export async function DELETE(request: NextRequest) {
  try {
    const supabase = createServiceClient()
    const { searchParams } = new URL(request.url)
    const edgeId = searchParams.get('edgeId')

    if (!edgeId) {
      return NextResponse.json(
        { error: 'edgeId is required' },
        { status: 400 }
      )
    }

    const { error } = await supabase
      .from('edges')
      .delete()
      .eq('id', edgeId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete edge error:', error)
    return NextResponse.json(
      { error: 'Failed to delete edge' },
      { status: 500 }
    )
  }
}
