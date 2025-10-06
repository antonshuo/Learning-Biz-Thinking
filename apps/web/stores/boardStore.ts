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
      const { nodes } = get()

      // 如果沒有節點，返回畫布中心
      if (nodes.length === 0) {
        return { x: 400, y: 300 }
      }

      // 從畫布中心開始
      let position = { x: 400, y: 300 }

      const hasOverlap = (pos: { x: number; y: number }) => {
        return nodes.some(node => {
          const nodeX = node.position.x
          const nodeY = node.position.y
          const nodeW = 300  // 預設卡片寬度
          const nodeH = 200  // 預設卡片高度

          // 檢查邊界框重疊
          return !(
            pos.x + width < nodeX ||
            pos.x > nodeX + nodeW ||
            pos.y + height < nodeY ||
            pos.y > nodeY + nodeH
          )
        })
      }

      // 如果重疊，斜向位移直到不重疊（最多嘗試 50 次）
      let attempts = 0
      while (hasOverlap(position) && attempts < 50) {
        position.x += 40
        position.y += 24
        attempts++
      }

      return position
    }
  }))
)
