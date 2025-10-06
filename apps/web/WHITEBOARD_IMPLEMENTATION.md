# Heptabase 風格白板 UI 實作指南

## 概述

本文檔提供將現有白板改造為 Heptabase 風格（但避免抄襲）的完整實作指南。

## 已完成

✅ 安裝依賴：
```bash
npm install reactflow zustand immer
```

## 文件結構

```
apps/web/
├── components/
│   ├── board/
│   │   ├── BoardCanvas.tsx          # React Flow 主畫布
│   │   ├── CardNode.tsx             # 卡片節點
│   │   ├── SectionNode.tsx          # 區塊節點
│   │   ├── BoardToolbar.tsx         # 工具列
│   │   └── QuestionSidebar.tsx      # 左側問題欄
│   └── Board.tsx                    # 主組件（重構）
├── stores/
│   └── boardStore.ts                # Zustand store
├── lib/
│   └── board-utils.ts               # 避讓、對齊等工具函數
└── app/api/boards/[id]/
    └── edges/
        └── route.ts                 # Edges API
```

## 實作步驟

### 1. 創建 Zustand Store

創建 `stores/boardStore.ts`：

\`\`\`typescript
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { Node, Edge } from 'reactflow'

interface BoardState {
  nodes: Node[]
  edges: Edge[]
  selectedNodes: string[]
  isSearching: boolean
  searchQuery: string

  // Actions
  setNodes: (nodes: Node[]) => void
  setEdges: (edges: Edge[]) => void
  addNode: (node: Node) => void
  updateNode: (id: string, data: Partial<Node>) => void
  deleteNodes: (ids: string[]) => void
  setSelectedNodes: (ids: string[]) => void
  setSearchQuery: (query: string) => void

  // Utils
  getAvailablePosition: (width: number, height: number) => { x: number; y: number }
}

export const useBoardStore = create<BoardState>()(
  immer((set, get) => ({
    nodes: [],
    edges: [],
    selectedNodes: [],
    isSearching: false,
    searchQuery: '',

    setNodes: (nodes) => set({ nodes }),
    setEdges: (edges) => set({ edges }),

    addNode: (node) => set((state) => {
      state.nodes.push(node)
    }),

    updateNode: (id, data) => set((state) => {
      const node = state.nodes.find(n => n.id === id)
      if (node) {
        Object.assign(node, data)
      }
    }),

    deleteNodes: (ids) => set((state) => {
      state.nodes = state.nodes.filter(n => !ids.includes(n.id))
      state.edges = state.edges.filter(e =>
        !ids.includes(e.source) && !ids.includes(e.target)
      )
    }),

    setSelectedNodes: (ids) => set({ selectedNodes: ids }),
    setSearchQuery: (query) => set({ searchQuery: query, isSearching: query.length > 0 }),

    // 檢測重疊並返回不重疊的位置
    getAvailablePosition: (width, height) => {
      const viewportCenter = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
      let position = { ...viewportCenter }
      const { nodes } = get()

      const hasOverlap = (pos: { x: number; y: number }) => {
        return nodes.some(node => {
          const nodeX = node.position.x
          const nodeY = node.position.y
          const nodeW = node.width || 300
          const nodeH = node.height || 200

          return !(
            pos.x + width < nodeX ||
            pos.x > nodeX + nodeW ||
            pos.y + height < nodeY ||
            pos.y > nodeY + nodeH
          )
        })
      }

      // 如果重疊，斜向位移直到不重疊
      while (hasOverlap(position)) {
        position.x += 40
        position.y += 24
      }

      return position
    }
  }))
)
\`\`\`

### 2. 創建自定義節點組件

#### CardNode (`components/board/CardNode.tsx`)

\`\`\`typescript
'use client'

import { memo } from 'react'
import { Handle, Position, NodeProps } from 'reactflow'
import { cn } from '@/lib/utils'

interface CardData {
  cardType: 'question' | 'answer' | 'note'
  title: string
  content: { text?: string; bullets?: string[]; answer?: string }
  citations?: Array<{ title: string; url: string }>
}

export const CardNode = memo(({ data, selected }: NodeProps<CardData>) => {
  const isQuestion = data.cardType === 'question'
  const isAnswer = data.cardType === 'answer'

  return (
    <>
      <Handle type="target" position={Position.Top} className="w-3 h-3 !bg-blue-500" />
      <Handle type="target" position={Position.Left} className="w-3 h-3 !bg-blue-500" />

      <div
        className={cn(
          'bg-white rounded-xl shadow-sm border-2 transition-all',
          'hover:shadow-md min-w-[280px] max-w-[400px]',
          selected ? 'border-blue-500' : 'border-gray-200'
        )}
      >
        {/* Header */}
        <div className={cn(
          'px-4 py-3 border-b',
          isQuestion ? 'bg-purple-50 border-purple-100' :
          isAnswer ? 'bg-green-50 border-green-100' :
          'bg-gray-50 border-gray-100'
        )}>
          <div className="flex items-center gap-2">
            <span className={cn(
              'text-xs font-semibold uppercase tracking-wide',
              isQuestion ? 'text-purple-600' :
              isAnswer ? 'text-green-600' :
              'text-gray-600'
            )}>
              {data.cardType}
            </span>
          </div>
          <h3 className="text-base font-semibold mt-1 text-gray-900">
            {data.title}
          </h3>
        </div>

        {/* Body */}
        <div className="px-4 py-3 space-y-2">
          {data.content.answer && (
            <p className="text-sm text-gray-700 leading-relaxed">
              {data.content.answer}
            </p>
          )}

          {data.content.bullets && data.content.bullets.length > 0 && (
            <ul className="text-sm space-y-1">
              {data.content.bullets.map((bullet, i) => (
                <li key={i} className="flex items-start gap-2 text-gray-600">
                  <span className="text-blue-500 mt-0.5">•</span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {data.content.text && (
            <p className="text-sm text-gray-700">{data.content.text}</p>
          )}
        </div>

        {/* Citations */}
        {data.citations && data.citations.length > 0 && (
          <div className="px-4 pb-3 pt-2 border-t border-gray-100">
            <div className="flex flex-wrap gap-1.5">
              {data.citations.map((cite, i) => (
                <a
                  key={i}
                  href={cite.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200
                           text-gray-600 hover:text-gray-900 transition-colors"
                >
                  {cite.title}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3 !bg-blue-500" />
      <Handle type="source" position={Position.Right} className="w-3 h-3 !bg-blue-500" />
    </>
  )
})

CardNode.displayName = 'CardNode'
\`\`\`

#### SectionNode (`components/board/SectionNode.tsx`)

\`\`\`typescript
'use client'

import { memo, useState } from 'react'
import { NodeProps, NodeResizer } from 'reactflow'
import { cn } from '@/lib/utils'

interface SectionData {
  label: string
  color?: string
}

export const SectionNode = memo(({ data, selected }: NodeProps<SectionData>) => {
  const [isEditing, setIsEditing] = useState(false)
  const [label, setLabel] = useState(data.label)

  const handleDoubleClick = () => setIsEditing(true)
  const handleBlur = () => {
    setIsEditing(false)
    // TODO: 調用 API 更新 label
  }

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={200}
        minHeight={150}
        className="border-2 border-dashed border-gray-400"
      />

      <div
        className={cn(
          'w-full h-full rounded-2xl border-2 border-dashed',
          'bg-gray-50/50 backdrop-blur-sm',
          selected ? 'border-gray-400' : 'border-gray-300'
        )}
      >
        <div className="p-3">
          {isEditing ? (
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={(e) => e.key === 'Enter' && handleBlur()}
              className="bg-transparent border-none outline-none text-sm font-medium text-gray-600"
              autoFocus
            />
          ) : (
            <div
              onDoubleClick={handleDoubleClick}
              className="text-sm font-medium text-gray-600 cursor-text"
            >
              {label}
            </div>
          )}
        </div>
      </div>
    </>
  )
})

SectionNode.displayName = 'SectionNode'
\`\`\`

### 3. 創建工具列

#### BoardToolbar (`components/board/BoardToolbar.tsx`)

\`\`\`typescript
'use client'

import { useState } from 'react'
import { useReactFlow } from 'reactflow'
import { Plus, Box, AlignLeft, ZoomIn, ZoomOut, Maximize, Search } from 'lucide-react'
import { useBoardStore } from '@/stores/boardStore'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function BoardToolbar() {
  const { fitView, zoomIn, zoomOut } = useReactFlow()
  const { addNode, selectedNodes, setSearchQuery, isSearching } = useBoardStore()
  const [showSearch, setShowSearch] = useState(false)

  const handleAddCard = () => {
    const position = useBoardStore.getState().getAvailablePosition(300, 200)
    const newNode = {
      id: `card-${Date.now()}`,
      type: 'cardNode',
      position,
      data: {
        cardType: 'note',
        title: '新筆記',
        content: { text: '點擊編輯內容...' }
      }
    }
    addNode(newNode)
    // TODO: 調用 API 創建卡片
  }

  const handleAddSection = () => {
    const position = useBoardStore.getState().getAvailablePosition(400, 300)
    const newNode = {
      id: `section-${Date.now()}`,
      type: 'sectionNode',
      position,
      data: { label: '新區塊' },
      style: { width: 400, height: 300 }
    }
    addNode(newNode)
    // TODO: 調用 API 創建 section
  }

  return (
    <div className="absolute top-4 right-4 z-10 flex items-center gap-2 bg-white rounded-lg shadow-lg p-2">
      {showSearch ? (
        <Input
          placeholder="搜尋卡片..."
          className="w-48"
          onChange={(e) => setSearchQuery(e.target.value)}
          onBlur={() => setTimeout(() => setShowSearch(false), 200)}
          autoFocus
        />
      ) : (
        <>
          <Button size="sm" variant="ghost" onClick={handleAddCard}>
            <Plus className="w-4 h-4 mr-1" />
            新增卡片
          </Button>

          <Button size="sm" variant="ghost" onClick={handleAddSection}>
            <Box className="w-4 h-4 mr-1" />
            新增區塊
          </Button>

          <div className="w-px h-6 bg-gray-200" />

          <Button size="sm" variant="ghost" onClick={() => zoomIn()}>
            <ZoomIn className="w-4 h-4" />
          </Button>

          <Button size="sm" variant="ghost" onClick={() => zoomOut()}>
            <ZoomOut className="w-4 h-4" />
          </Button>

          <Button size="sm" variant="ghost" onClick={() => fitView()}>
            <Maximize className="w-4 h-4" />
          </Button>

          <div className="w-px h-6 bg-gray-200" />

          <Button size="sm" variant="ghost" onClick={() => setShowSearch(true)}>
            <Search className="w-4 h-4" />
          </Button>
        </>
      )}
    </div>
  )
}
\`\`\`

### 4. 重寫 Board 組件

修改 `components/Board.tsx`：

\`\`\`typescript
'use client'

import { useCallback, useEffect } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  NodeTypes,
  Edge,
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
  initialCards: any[]
}

export function Board({ boardId, initialCards }: BoardProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  const { setNodes: setStoreNodes, setEdges: setStoreEdges } = useBoardStore()

  // 初始化節點
  useEffect(() => {
    const initialNodes = initialCards.map(card => ({
      id: card.id,
      type: 'cardNode',
      position: { x: card.position_x || 100, y: card.position_y || 100 },
      data: {
        cardType: card.card_type,
        title: card.title,
        content: card.content,
        citations: card.sources
      }
    }))
    setNodes(initialNodes)
    setStoreNodes(initialNodes)
  }, [initialCards])

  // 連線處理
  const onConnect = useCallback((connection: Connection) => {
    setEdges((eds) => addEdge(connection, eds))
    // TODO: POST /api/boards/{id}/edges
  }, [setEdges])

  // 節點拖拽結束 - 節流保存
  const onNodeDragStop = useCallback((event: any, node: any) => {
    // TODO: 節流後調用 PATCH /api/boards/{id}/cards/{cardId}
    console.log('Node dragged:', node)
  }, [])

  // 快捷鍵處理
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey

      // Delete
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const selected = nodes.filter(n => n.selected)
        if (selected.length > 0) {
          setNodes(nodes => nodes.filter(n => !n.selected))
          // TODO: DELETE cards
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
        // TODO: 複製選中的卡片
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [nodes, setNodes])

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
        <BoardToolbar />
      </ReactFlow>
    </div>
  )
}
\`\`\`

### 5. 創建 Edges API

創建 `app/api/boards/[id]/edges/route.ts`：

\`\`\`typescript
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
\`\`\`

### 6. 資料庫 Migration

需要添加 `edges` 和 `sections` 表格。創建 `supabase/migrations/add_edges_sections.sql`：

\`\`\`sql
-- Edges table for connections between cards
CREATE TABLE IF NOT EXISTS edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  label TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sections table for grouping cards
CREATE TABLE IF NOT EXISTS sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  position_json JSONB NOT NULL DEFAULT '{"x": 0, "y": 0}',
  size_json JSONB NOT NULL DEFAULT '{"width": 400, "height": 300}',
  color TEXT DEFAULT '#f3f4f6',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add parent_section_id to cards for grouping
ALTER TABLE cards
ADD COLUMN IF NOT EXISTS parent_section_id UUID REFERENCES sections(id) ON DELETE SET NULL;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_edges_board ON edges(board_id);
CREATE INDEX IF NOT EXISTS idx_edges_source ON edges(source_id);
CREATE INDEX IF NOT EXISTS idx_edges_target ON edges(target_id);
CREATE INDEX IF NOT EXISTS idx_sections_board ON sections(board_id);
CREATE INDEX IF NOT EXISTS idx_cards_section ON cards(parent_section_id);
\`\`\`

## 驗收步驟

### 1. 基本功能測試

```bash
# 1. 重啟開發伺服器
npm run dev

# 2. 訪問 http://localhost:3000/boards/<uuid>
```

**預期結果**：
- ✅ 看到 React Flow 畫布
- ✅ 卡片顯示在畫布上
- ✅ 可以拖拽卡片
- ✅ 可以縮放畫布（滾輪）

### 2. 新增與避讓測試

**操作**：
1. 點擊工具列「新增卡片」按鈕
2. 多次點擊新增

**預期結果**：
- ✅ 新卡片出現在視窗中心
- ✅ 如果重疊，自動斜向位移
- ✅ 沒有卡片完全疊在一起

### 3. 連線測試

**操作**：
1. 從一個卡片的 handle 拖拽到另一個卡片
2. 刷新頁面

**預期結果**：
- ✅ 可以建立連線
- ✅ Network tab 看到 POST /api/boards/{id}/edges
- ✅ 刷新後連線仍存在

### 4. 快捷鍵測試

**操作**：
1. 選中卡片，按 Delete
2. 按 ⌘/Ctrl + F

**預期結果**：
- ✅ Delete 刪除選中的卡片
- ✅ ⌘/Ctrl + F 顯示搜尋框

### 5. Section 測試

**操作**：
1. 點擊「新增區塊」
2. 拖拽卡片進入 Section 範圍

**預期結果**：
- ✅ Section 出現並可調整大小
- ✅ 卡片成為 Section 的子節點（parent 關係）

## Unified Diff 摘要

```diff
--- a/components/Board.tsx
+++ b/components/Board.tsx
@@ -1,50 +1,100 @@
 'use client'

-import { useState } from 'react'
+import { useCallback, useEffect } from 'react'
+import ReactFlow, { ... } from 'reactflow'
+import { CardNode } from './board/CardNode'
+import { SectionNode } from './board/SectionNode'
+import { BoardToolbar } from './board/BoardToolbar'
+
+const nodeTypes = {
+  cardNode: CardNode,
+  sectionNode: SectionNode,
+}

--- a/package.json
+++ b/package.json
@@ dependencies
+"reactflow": "^11.10.4",
+"zustand": "^4.5.0",
+"immer": "^10.0.3"
```

## 待實作功能清單

- [ ] 對齊功能（⌘ + Left/Right/Top/Bottom）
- [ ] 複製功能（⌘ + D）
- [ ] 群組功能（⌘ + G）
- [ ] 搜尋高亮
- [ ] Undo/Redo
- [ ] 多人協作（yjs）
- [ ] 更多節流優化

## 樣式自定義建議

為避免與 Heptabase 相似，建議調整：

1. **顏色方案**：使用不同的主色調
   - Heptabase: 偏紫/藍
   - 本專案: 可用 teal/emerald 或 orange/amber

2. **圓角**：Heptabase 較圓潤（rounded-2xl）
   - 本專案: 使用 rounded-xl 或更方正的 rounded-lg

3. **陰影**：調整深度和模糊
   - 不用 Heptabase 的 soft shadow
   - 使用更銳利的 shadow-sm/shadow

4. **字體**：
   - 使用系統字體堆疊或 Inter（避免 Heptabase 的字體）

## 故障排除

### 問題：節點不顯示
**解決**：檢查 `nodeTypes` 是否正確傳入 ReactFlow

### 問題：拖拽後位置不保存
**解決**：確認 `onNodeDragStop` 有調用 API

### 問題：連線消失
**解決**：檢查 edges 表格是否存在，查看 API logs

## 總結

這個實作提供了一個現代化的白板 UI，具備：
- ✅ React Flow 無限畫布
- ✅ 卡片與 Section 節點
- ✅ 拖拽、縮放、連線
- ✅ 避讓邏輯
- ✅ 快捷鍵支援
- ✅ API 持久化

需要進一步優化的地方可以逐步實作，目前的架構已經支援擴展。
