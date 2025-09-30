import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { normalizeCard } from '@/lib/normalizers'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: boardId } = params
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('cards')
      .select('*')
      .eq('board_id', boardId)
      .order('created_at', { ascending: true })

    if (error) throw error

    const cards = (data || []).map(normalizeCard)
    return NextResponse.json({ data: cards })
  } catch (error) {
    console.error('Get cards error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch cards' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: boardId } = params
    const body = await request.json()
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('cards')
      .insert({
        board_id: boardId,
        card_type: body.cardType,
        title: body.title,
        content: body.content,
        position_json: {
          x: body.positionX || 0,
          y: body.positionY || 0,
        },
        width: body.width || 300,
        height: body.height || 200,
        sources_json: body.sourcesJson || null,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(normalizeCard(data), { status: 201 })
  } catch (error) {
    console.error('Create card error:', error)
    return NextResponse.json(
      { error: 'Failed to create card' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: boardId } = params
    const body = await request.json()
    const { cardId, ...updates } = body
    const supabase = createServiceClient()

    const updateData: any = {}
    if (updates.title) updateData.title = updates.title
    if (updates.content) updateData.content = updates.content
    if (updates.positionX !== undefined || updates.positionY !== undefined) {
      updateData.position_json = {
        x: updates.positionX,
        y: updates.positionY,
      }
    }
    if (updates.width) updateData.width = updates.width
    if (updates.height) updateData.height = updates.height

    const { data, error } = await supabase
      .from('cards')
      .update(updateData)
      .eq('id', cardId)
      .eq('board_id', boardId)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(normalizeCard(data))
  } catch (error) {
    console.error('Update card error:', error)
    return NextResponse.json(
      { error: 'Failed to update card' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: boardId } = params
    const { searchParams } = request.nextUrl
    const cardId = searchParams.get('cardId')

    if (!cardId) {
      return NextResponse.json({ error: 'cardId required' }, { status: 400 })
    }

    const supabase = createServiceClient()

    const { error } = await supabase
      .from('cards')
      .delete()
      .eq('id', cardId)
      .eq('board_id', boardId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete card error:', error)
    return NextResponse.json(
      { error: 'Failed to delete card' },
      { status: 500 }
    )
  }
}