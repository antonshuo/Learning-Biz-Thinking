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

-- Comments
COMMENT ON TABLE edges IS 'Stores connections between cards in the whiteboard';
COMMENT ON TABLE sections IS 'Stores section containers for grouping cards';
COMMENT ON COLUMN cards.parent_section_id IS 'References the section that contains this card';
