'use client'

import { useState } from 'react'

interface BoardProps {
  boardId: string
  cards: any[]
  onUpdateCard: (cardId: string, updates: any) => void
  onDeleteCard: (cardId: string) => void
  onAddCard: (card: any) => void
}

export function Board({ boardId, cards, onUpdateCard, onDeleteCard, onAddCard }: BoardProps) {
  const [draggedCard, setDraggedCard] = useState<string | null>(null)

  const handleDragStart = (cardId: string) => {
    setDraggedCard(cardId)
  }

  const handleDragEnd = (e: React.DragEvent, cardId: string) => {
    const rect = e.currentTarget.parentElement?.getBoundingClientRect()
    if (!rect) return

    const positionX = e.clientX - rect.left
    const positionY = e.clientY - rect.top

    onUpdateCard(cardId, { positionX, positionY })
    setDraggedCard(null)
  }

  const handleAddNoteCard = () => {
    const newCard = {
      cardType: 'note',
      title: '新筆記',
      content: { text: '點擊編輯...' },
      positionX: 100,
      positionY: 100,
      width: 300,
      height: 200,
    }
    onAddCard(newCard)
  }

  return (
    <div className="relative w-full h-full bg-gray-100">
      {/* Toolbar */}
      <div className="absolute top-0 left-0 right-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center z-10">
        <h2 className="text-lg font-semibold">分析白板</h2>
        <button
          onClick={handleAddNoteCard}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          + 新增筆記
        </button>
      </div>

      {/* Canvas */}
      <div className="absolute top-16 left-0 right-0 bottom-0 overflow-auto">
        <div className="relative min-w-[2000px] min-h-[2000px]">
          {cards.map((card) => (
            <DraggableCard
              key={card.id}
              card={card}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDelete={onDeleteCard}
              isDragging={draggedCard === card.id}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

interface DraggableCardProps {
  card: any
  onDragStart: (cardId: string) => void
  onDragEnd: (e: React.DragEvent, cardId: string) => void
  onDelete: (cardId: string) => void
  isDragging: boolean
}

function DraggableCard({ card, onDragStart, onDragEnd, onDelete, isDragging }: DraggableCardProps) {
  const style = {
    position: 'absolute' as const,
    left: card.positionX || 0,
    top: card.positionY || 0,
    width: card.width || 300,
    minHeight: card.height || 200,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      style={style}
      draggable
      onDragStart={() => onDragStart(card.id)}
      onDragEnd={(e) => onDragEnd(e, card.id)}
      className="bg-white rounded-lg shadow-md border border-gray-200 p-4 cursor-move hover:shadow-lg transition"
    >
      {/* Card Header */}
      <div className="flex justify-between items-start mb-2">
        <span className="text-xs font-medium text-gray-500 uppercase">
          {card.cardType}
        </span>
        <button
          onClick={() => onDelete(card.id)}
          className="text-gray-400 hover:text-red-600 transition"
        >
          ✕
        </button>
      </div>

      {/* Card Content */}
      <h3 className="font-semibold mb-2">{card.title}</h3>

      {card.cardType === 'answer' && (
        <div className="space-y-2">
          <p className="text-sm text-gray-600">{card.content.answer?.substring(0, 150)}...</p>
          {card.content.bullets && (
            <ul className="text-xs space-y-1">
              {card.content.bullets.slice(0, 3).map((bullet: string, i: number) => (
                <li key={i} className="text-gray-600">
                  • {bullet}
                </li>
              ))}
            </ul>
          )}
          {card.content.confidence && (
            <div className="text-xs text-gray-500">
              可信度: {(card.content.confidence * 100).toFixed(0)}%
            </div>
          )}
        </div>
      )}

      {card.cardType === 'note' && (
        <p className="text-sm text-gray-600">{card.content.text}</p>
      )}

      {card.cardType === 'question' && (
        <div className="space-y-1">
          <p className="text-sm">{card.content.questionText}</p>
          <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
            {card.content.category}
          </span>
        </div>
      )}
    </div>
  )
}