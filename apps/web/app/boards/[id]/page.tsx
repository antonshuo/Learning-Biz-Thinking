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
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [companyName, setCompanyName] = useState<string | null>(null)

  useEffect(() => {
    loadBoard()
  }, [id])

  const loadBoard = async () => {
    setLoading(true)
    try {
      // Handle "new" board creation
      if (id === 'new') {
        let urlCompanyId = searchParams.get('companyId')
        const urlCompanyName = searchParams.get('company')

        // 如果沒有 companyId 但有 company 名稱，自動建立公司記錄
        if (!urlCompanyId && urlCompanyName) {
          console.log(`[Board] Auto-creating company: ${urlCompanyName}`)

          try {
            const createCompanyRes = await fetch('/api/companies', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: urlCompanyName,
                description: `${urlCompanyName} - 自動建立`,
              }),
            })

            if (createCompanyRes.ok) {
              const { company } = await createCompanyRes.json()
              urlCompanyId = company.id
              console.log(`[Board] Company created/found: ${company.name} (ID: ${urlCompanyId})`)
            } else {
              console.error('[Board] Failed to create company')
            }
          } catch (error) {
            console.error('[Board] Error creating company:', error)
          }
        }

        // 設置狀態
        setCompanyId(urlCompanyId)
        setCompanyName(urlCompanyName)

        const boardTitle = urlCompanyName || urlCompanyId ? `${urlCompanyName || '公司'} 調研白板` : '新白板'

        const response = await fetch('/api/boards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            companyId: urlCompanyId,
            title: boardTitle,
            description: urlCompanyName ? `${urlCompanyName} 的調研分析` : '',
          }),
        })

        if (!response.ok) throw new Error('Failed to create board')

        const newBoard = await response.json()

        // Set the actual board ID immediately
        setActualBoardId(newBoard.id)
        setBoard(newBoard)
        setCards([])

        // Replace URL with new board ID (non-blocking)
        const queryParams = []
        if (urlCompanyId) queryParams.push(`companyId=${urlCompanyId}`)
        if (urlCompanyName) queryParams.push(`company=${encodeURIComponent(urlCompanyName)}`)
        const queryString = queryParams.length > 0 ? `?${queryParams.join('&')}` : ''

        setTimeout(() => {
          router.replace(`/boards/${newBoard.id}${queryString}`)
        }, 0)

        setLoading(false)
        return
      }

      // Load existing board
      setActualBoardId(id)

      // Get companyId and companyName from URL or board data
      const urlCompanyId = searchParams.get('companyId')
      const urlCompanyName = searchParams.get('company')

      const [boardRes, cardsRes] = await Promise.all([
        fetch(`/api/boards/${id}`),
        fetch(`/api/boards/${id}/cards`),
      ])

      const boardData = await boardRes.json()
      const cardsData = await cardsRes.json()

      // Priority: URL param > board.company_id
      setCompanyId(urlCompanyId || boardData.company_id || null)
      setCompanyName(urlCompanyName)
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
        <QuestionPanel
          boardId={actualBoardId}
          companyId={companyId}
          companyName={companyName}
          onAddCard={handleAddCard}
        />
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