'use client'

import { useCallback, useEffect, useRef } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  NodeTypes,
} from 'reactflow'
import 'reactflow/dist/style.css'

import { CardNode } from './board/CardNode'
import { SectionNode } from './board/SectionNode'
import { BoardToolbar } from './board/BoardToolbar'
import { useBoardStore } from '@/stores/boardStore'

const nodeTypes: NodeTypes = {
  cardNode: CardNode,
  sectionNode: SectionNode,
}

interface BoardProps {
  boardId: string
  cards: any[]
  onUpdateCard: (cardId: string, updates: any) => void
  onDeleteCard: (cardId: string) => void
  onAddCard: (card: any) => void
}

export function Board({ boardId, cards, onUpdateCard, onDeleteCard, onAddCard }: BoardProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const initializedRef = useRef(false)

  const { setNodes: setStoreNodes, setEdges: setStoreEdges } = useBoardStore()

  // 尋找空白位置放置新卡片
  const findAvailablePosition = useCallback((existingNodes: any[], preferredX?: number, preferredY?: number) => {
    const CARD_WIDTH = 300
    const CARD_HEIGHT = 200
    const MARGIN = 20
    const START_X = 100
    const START_Y = 100
    const COLS = 5 // 每行最多5張卡片

    // 檢查位置是否被占用
    const isPositionOccupied = (x: number, y: number) => {
      return existingNodes.some(node => {
        const dx = Math.abs(node.position.x - x)
        const dy = Math.abs(node.position.y - y)
        return dx < CARD_WIDTH + MARGIN && dy < CARD_HEIGHT + MARGIN
      })
    }

    // 如果提供了偏好位置，先檢查該位置是否可用
    if (preferredX !== undefined && preferredY !== undefined) {
      if (!isPositionOccupied(preferredX, preferredY)) {
        return { x: preferredX, y: preferredY }
      }
    }

    // 螺旋搜索空白位置
    let row = 0
    let col = 0
    let maxAttempts = 100 // 最多嘗試100個位置

    for (let i = 0; i < maxAttempts; i++) {
      const x = START_X + col * (CARD_WIDTH + MARGIN)
      const y = START_Y + row * (CARD_HEIGHT + MARGIN)

      if (!isPositionOccupied(x, y)) {
        return { x, y }
      }

      // 移動到下一個位置（從左到右，從上到下）
      col++
      if (col >= COLS) {
        col = 0
        row++
      }
    }

    // 如果找不到空白位置，隨機偏移
    return {
      x: START_X + Math.random() * 100,
      y: START_Y + Math.random() * 100
    }
  }, [])

  // 初始化節點 - 只在首次載入時執行
  useEffect(() => {
    if (!initializedRef.current && cards.length > 0) {
      initializedRef.current = true

      const initialNodes: any[] = []

      cards.forEach((card) => {
        // 總是檢查位置是否會重疊，如果重疊則重新計算
        const savedPosition = (card.positionX !== null && card.positionX !== undefined &&
                               card.positionY !== null && card.positionY !== undefined)
          ? { x: card.positionX, y: card.positionY }
          : undefined

        // 使用 findAvailablePosition，如果有保存的位置則作為偏好位置嘗試
        const position = savedPosition
          ? findAvailablePosition(initialNodes, savedPosition.x, savedPosition.y)
          : findAvailablePosition(initialNodes)

        initialNodes.push({
          id: card.id,
          type: 'cardNode',
          position,
          data: {
            cardType: card.cardType,
            title: card.title,
            content: card.content,
            citations: card.content?.sources || [],
            onUpdateCard,
            onDeleteCard
          }
        })
      })

      setNodes(initialNodes)
      setStoreNodes(initialNodes)
    }
  }, [cards, setNodes, setStoreNodes, onUpdateCard, onDeleteCard, findAvailablePosition])

  // 監聽新增卡片 - 檢查是否有新卡片加入
  useEffect(() => {
    if (!initializedRef.current) return

    const existingIds = new Set(nodes.map(n => n.id))
    const newCards = cards.filter(card => !existingIds.has(card.id))

    if (newCards.length > 0) {
      const newNodes: any[] = []

      newCards.forEach((card) => {
        // 總是檢查位置是否會重疊，如果重疊則重新計算
        const savedPosition = (card.positionX !== null && card.positionX !== undefined &&
                               card.positionY !== null && card.positionY !== undefined)
          ? { x: card.positionX, y: card.positionY }
          : undefined

        // 計算當前所有節點（包括已添加的新節點）
        const allCurrentNodes = [...nodes, ...newNodes]

        // 使用 findAvailablePosition，如果有保存的位置則作為偏好位置嘗試
        const position = savedPosition
          ? findAvailablePosition(allCurrentNodes, savedPosition.x, savedPosition.y)
          : findAvailablePosition(allCurrentNodes)

        // 如果計算出的位置與保存的位置不同，更新數據庫
        if (!savedPosition || position.x !== savedPosition.x || position.y !== savedPosition.y) {
          onUpdateCard(card.id, {
            positionX: position.x,
            positionY: position.y
          })
        }

        newNodes.push({
          id: card.id,
          type: 'cardNode',
          position,
          data: {
            cardType: card.cardType,
            title: card.title,
            content: card.content,
            citations: card.content?.sources || [],
            onUpdateCard,
            onDeleteCard
          }
        })
      })

      setNodes(prevNodes => [...prevNodes, ...newNodes])
    }
  }, [cards, nodes, setNodes, onUpdateCard, onDeleteCard, findAvailablePosition])

  // 同步卡片數據變化到節點 - 當卡片內容被編輯時更新節點
  useEffect(() => {
    if (!initializedRef.current) return

    setNodes(prevNodes =>
      prevNodes.map(node => {
        const card = cards.find(c => c.id === node.id)
        if (card) {
          return {
            ...node,
            data: {
              ...node.data,
              cardType: card.cardType,
              title: card.title,
              content: card.content,
              citations: card.content?.sources || [],
              onUpdateCard,
              onDeleteCard
            }
          }
        }
        return node
      })
    )
  }, [cards, onUpdateCard, onDeleteCard, setNodes])

  // 連線處理
  const onConnect = useCallback((connection: Connection) => {
    setEdges((eds) => addEdge(connection, eds))
    // TODO: POST /api/boards/{id}/edges
  }, [setEdges])

  // 節點拖拽結束 - 保存位置
  const onNodeDragStop = useCallback((event: any, node: any) => {
    onUpdateCard(node.id, {
      positionX: node.position.x,
      positionY: node.position.y
    })
  }, [onUpdateCard])

  // 快捷鍵處理
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey

      // 檢查是否正在編輯（輸入框或文本框處於焦點）
      const isEditing = document.activeElement?.tagName === 'INPUT' ||
                        document.activeElement?.tagName === 'TEXTAREA'

      // Delete - 只在非編輯狀態下刪除卡片
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isEditing) {
        const selected = nodes.filter(n => n.selected)
        if (selected.length > 0) {
          e.preventDefault() // 防止瀏覽器返回
          selected.forEach(n => onDeleteCard(n.id))
          setNodes(nodes => nodes.filter(n => !n.selected))
        }
      }

      // ⌘/Ctrl + F: Search
      if (isMod && e.key === 'f') {
        e.preventDefault()
        // TODO: 觸發搜尋
      }

      // ⌘/Ctrl + D: Duplicate
      if (isMod && e.key === 'd') {
        e.preventDefault()
        const selected = nodes.filter(n => n.selected)
        if (selected.length > 0) {
          selected.forEach(node => {
            const newCard = {
              ...node.data,
              positionX: node.position.x + 40,
              positionY: node.position.y + 40,
            }
            onAddCard(newCard)
          })
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [nodes, setNodes, onDeleteCard, onAddCard])

  return (
    <div className="w-full h-[calc(100vh-64px)]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDragStop={onNodeDragStop}
        nodeTypes={nodeTypes}
        snapToGrid
        snapGrid={[8, 8]}
        fitView
        className="bg-gray-50"
      >
        <Background color="#ddd" gap={16} />
        <Controls className="!bottom-4 !right-4" />
        <MiniMap className="!bottom-4 !left-4" />
        <BoardToolbar boardId={boardId} onAddCard={onAddCard} />
      </ReactFlow>
    </div>
  )
}
