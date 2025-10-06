# 白板 UI 設置指南

## ✅ 已完成項目

1. **Zustand Store**: `stores/boardStore.ts` - 狀態管理 + 碰撞檢測
2. **React Flow 自定義節點**:
   - `components/board/CardNode.tsx` - 卡片節點
   - `components/board/SectionNode.tsx` - 區塊節點
3. **主組件**:
   - `components/Board.tsx` - 重寫使用 React Flow
   - `components/board/BoardToolbar.tsx` - 工具列
4. **API 路由**: `app/api/boards/[id]/edges/route.ts` - 連線管理
5. **依賴安裝**: reactflow, zustand, immer, lucide-react

## 🔧 待執行步驟

### 1. 資料庫 Migration

在 Supabase Dashboard 執行以下 SQL：

**位置**: Supabase Dashboard → SQL Editor → New Query

**SQL 檔案**: `supabase/migrations/add_edges_sections.sql`

或直接複製以下 SQL 執行：

```sql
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
```

### 2. 驗證步驟

#### A. 確認開發伺服器正在運行

```bash
# 如果未啟動，執行：
npm run dev
```

伺服器應該在 http://localhost:3000

#### B. 測試基本功能

1. **訪問白板頁面**:
   - 進入任一公司的白板頁面
   - 例如: `http://localhost:3000/boards/<board-id>`

2. **測試 React Flow 畫布**:
   - ✅ 看到無限畫布背景（灰色網格）
   - ✅ 卡片可以拖拽移動
   - ✅ 使用滾輪可以縮放
   - ✅ 右下角有 Controls（放大/縮小按鈕）
   - ✅ 左下角有 MiniMap（縮略圖）

3. **測試工具列功能**:
   - ✅ 右上角看到工具列
   - ✅ 點擊「新增卡片」按鈕
   - ✅ 新卡片出現在視窗中心
   - ✅ 多次新增，卡片自動避開重疊（斜向位移）

4. **測試連線功能**:
   - ✅ 將滑鼠移到卡片邊緣，看到連接點（藍色圓點）
   - ✅ 從一個卡片的連接點拖拽到另一個卡片
   - ✅ 建立連線
   - ⚠️ 刷新頁面後連線應保持（需要資料庫 migration）

5. **測試快捷鍵**:
   - ✅ 選中卡片後按 `Delete` 或 `Backspace` 刪除
   - ✅ 選中卡片後按 `⌘/Ctrl + D` 複製
   - ✅ 按 `⌘/Ctrl + F` 顯示搜尋框

6. **測試網格吸附**:
   - ✅ 拖拽卡片時感受到 8px 網格吸附效果

## 🎯 核心功能說明

### 拖拽避讓邏輯

位置: `stores/boardStore.ts:99-127`

- 新卡片預設出現在視窗中心
- 如果檢測到重疊，自動斜向位移（+40px x, +24px y）
- 循環檢測直到找到不重疊的位置

### 快捷鍵

位置: `components/Board.tsx:72-110`

| 快捷鍵 | 功能 |
|--------|------|
| `Delete` / `Backspace` | 刪除選中的卡片 |
| `⌘/Ctrl + D` | 複製選中的卡片 |
| `⌘/Ctrl + F` | 顯示搜尋框 |

### 網格吸附

位置: `components/Board.tsx:122-123`

```tsx
snapToGrid
snapGrid={[8, 8]}
```

所有卡片位置自動對齊到 8px 網格。

## 🐛 故障排除

### 問題：卡片不顯示

**檢查**: 確認 `nodeTypes` 正確傳入 ReactFlow

```tsx
const nodeTypes: NodeTypes = {
  cardNode: CardNode,
  sectionNode: SectionNode,
}
```

### 問題：拖拽後位置不保存

**檢查**: `onNodeDragStop` 是否調用 API

位置: `components/Board.tsx:64-69`

### 問題：連線消失

**原因**: 尚未執行資料庫 migration

**解決**: 執行上方的 SQL migration

### 問題：Lucide icons 不顯示

**原因**: lucide-react 未安裝

**解決**:
```bash
npm install lucide-react
```

## 📊 資料庫架構

### edges 表格

| 欄位 | 類型 | 說明 |
|------|------|------|
| id | UUID | 主鍵 |
| board_id | UUID | 所屬白板 |
| source_id | UUID | 起點卡片 |
| target_id | UUID | 終點卡片 |
| label | TEXT | 連線標籤（可選） |

### sections 表格

| 欄位 | 類型 | 說明 |
|------|------|------|
| id | UUID | 主鍵 |
| board_id | UUID | 所屬白板 |
| label | TEXT | 區塊標題 |
| position_json | JSONB | 位置 `{"x": 0, "y": 0}` |
| size_json | JSONB | 尺寸 `{"width": 400, "height": 300}` |
| color | TEXT | 背景顏色 |

## 🚀 下一步優化

完成基本功能後，可以考慮以下進階功能：

- [ ] 對齊功能（⌘ + Left/Right/Top/Bottom）
- [ ] 群組功能（⌘ + G）
- [ ] 搜尋高亮
- [ ] Undo/Redo
- [ ] 節流優化（拖拽位置更新）
- [ ] Section 創建功能
- [ ] 多人協作（yjs）

## 📝 技術棧

- **React Flow**: 無限畫布庫
- **Zustand**: 狀態管理
- **Immer**: 不可變更新
- **Lucide React**: 圖標庫
- **Tailwind CSS**: 樣式框架
- **Next.js 14**: App Router
- **Supabase**: 後端資料庫
