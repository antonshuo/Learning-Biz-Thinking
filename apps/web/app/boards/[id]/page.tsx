'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Board } from '@/components/Board'
import { QuestionPanel } from '@/components/QuestionPanel'

export default function BoardPage({ params }: { params: { id: string } }) {
  const { id } = params
  const router = useRouter()
  const searchParams = useSearchParams()
  const [board, setBoard] = useState<any>(null)
  const [cards, setCards] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [actualBoardId, setActualBoardId] = useState<string | null>(null)

  useEffect(() => {
    loadBoard()
  }, [id])

  const loadBoard = async () => {
    setLoading(true)
    try {
      // Handle "new" board creation
      if (id === 'new') {
        const companyId = searchParams.get('companyId')
        const response = await fetch('/api/boards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            companyId,
            title: '新白板',
            description: '',
          }),
        })

        if (!response.ok) throw new Error('Failed to create board')

        const newBoard = await response.json()

        // Set the actual board ID immediately
        setActualBoardId(newBoard.id)
        setBoard(newBoard)
        setCards([])

        // Replace URL with new board ID (non-blocking)
        setTimeout(() => {
          router.replace(`/boards/${newBoard.id}${companyId ? `?companyId=${companyId}` : ''}`)
        }, 0)

        setLoading(false)
        return
      }

      // Load existing board
      setActualBoardId(id)
      const [boardRes, cardsRes] = await Promise.all([
        fetch(`/api/boards/${id}`),
        fetch(`/api/boards/${id}/cards`),
      ])

      const boardData = await boardRes.json()
      const cardsData = await cardsRes.json()

      setBoard(boardData)
      setCards(cardsData.data || [])
    } catch (error) {
      console.error('Failed to load board:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddCard = async (card: any) => {
    try {
      const response = await fetch(`/api/boards/${actualBoardId}/cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardType: card.cardType,
          title: card.title,
          content: card.content,
          positionX: card.positionX || 0,
          positionY: card.positionY || 0,
          width: card.width || 300,
          height: card.height || 200,
          sourcesJson: card.sourcesJson || null,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to add card')
      }

      const newCard = await response.json()
      setCards([...cards, newCard])
    } catch (error) {
      console.error('Failed to add card:', error)
      alert('新增卡片失敗：' + (error instanceof Error ? error.message : '未知錯誤'))
    }
  }

  const handleUpdateCard = async (cardId: string, updates: any) => {
    try {
      const response = await fetch(`/api/boards/${actualBoardId}/cards`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId, ...updates }),
      })

      const updatedCard = await response.json()
      setCards(cards.map((c) => (c.id === cardId ? updatedCard : c)))
    } catch (error) {
      console.error('Failed to update card:', error)
    }
  }

  const handleDeleteCard = async (cardId: string) => {
    try {
      await fetch(`/api/boards/${actualBoardId}/cards?cardId=${cardId}`, {
        method: 'DELETE',
      })

      setCards(cards.filter((c) => c.id !== cardId))
    } catch (error) {
      console.error('Failed to delete card:', error)
    }
  }

  if (loading || !actualBoardId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">載入中...</div>
      </div>
    )
  }

  return (
    <div className="flex h-screen">
      {/* Left Panel - Questions */}
      <div className="w-80 bg-gray-50 border-r border-gray-200 overflow-y-auto">
        <QuestionPanel boardId={actualBoardId} onAddCard={handleAddCard} />
      </div>

      {/* Main Canvas */}
      <div className="flex-1">
        <Board
          boardId={actualBoardId}
          cards={cards}
          onUpdateCard={handleUpdateCard}
          onDeleteCard={handleDeleteCard}
          onAddCard={handleAddCard}
        />
      </div>
    </div>
  )
}