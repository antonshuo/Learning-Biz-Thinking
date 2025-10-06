'use client'

import { useState } from 'react'
import { useReactFlow } from 'reactflow'
import { Plus, Box, ZoomIn, ZoomOut, Maximize, Search } from 'lucide-react'
import { useBoardStore } from '@/stores/boardStore'

interface BoardToolbarProps {
  boardId: string
  onAddCard: (card: any) => void
}

export function BoardToolbar({ boardId, onAddCard }: BoardToolbarProps) {
  const { fitView, zoomIn, zoomOut } = useReactFlow()
  const { setSearchQuery } = useBoardStore()
  const [showSearch, setShowSearch] = useState(false)

  const handleAddCard = () => {
    const position = useBoardStore.getState().getAvailablePosition(300, 200)
    const newCard = {
      cardType: 'note',
      title: '新筆記',
      content: { text: '點擊編輯內容...' },
      positionX: position.x,
      positionY: position.y,
      width: 300,
      height: 200,
    }
    onAddCard(newCard)
  }

  const handleAddSection = () => {
    const position = useBoardStore.getState().getAvailablePosition(400, 300)
    // TODO: 實作 section 創建邏輯
    console.log('Add section at', position)
  }

  return (
    <div className="absolute top-4 right-4 z-10 flex items-center gap-2 bg-white rounded-lg shadow-lg p-2">
      {showSearch ? (
        <input
          type="text"
          placeholder="搜尋卡片..."
          className="w-48 px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          onChange={(e) => setSearchQuery(e.target.value)}
          onBlur={() => setTimeout(() => setShowSearch(false), 200)}
          autoFocus
        />
      ) : (
        <>
          <button
            onClick={handleAddCard}
            className="px-3 py-1.5 text-sm flex items-center gap-1.5 hover:bg-gray-100 rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            新增卡片
          </button>

          <button
            onClick={handleAddSection}
            className="px-3 py-1.5 text-sm flex items-center gap-1.5 hover:bg-gray-100 rounded-md transition-colors"
          >
            <Box className="w-4 h-4" />
            新增區塊
          </button>

          <div className="w-px h-6 bg-gray-200" />

          <button
            onClick={() => zoomIn()}
            className="p-1.5 hover:bg-gray-100 rounded-md transition-colors"
            title="放大"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            onClick={() => zoomOut()}
            className="p-1.5 hover:bg-gray-100 rounded-md transition-colors"
            title="縮小"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <button
            onClick={() => fitView()}
            className="p-1.5 hover:bg-gray-100 rounded-md transition-colors"
            title="適應畫面"
          >
            <Maximize className="w-4 h-4" />
          </button>

          <div className="w-px h-6 bg-gray-200" />

          <button
            onClick={() => setShowSearch(true)}
            className="p-1.5 hover:bg-gray-100 rounded-md transition-colors"
            title="搜尋"
          >
            <Search className="w-4 h-4" />
          </button>
        </>
      )}
    </div>
  )
}
