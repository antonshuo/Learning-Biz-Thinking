-- RLS（Row Level Security）政策
-- 執行方式：在 Supabase Dashboard > SQL Editor 貼上並執行

-- 1. 啟用 RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE sources ENABLE ROW LEVEL SECURITY;

-- 2. Companies - 公開讀取（任何人都能看公司資料）
CREATE POLICY "Companies are viewable by everyone"
  ON companies FOR SELECT
  USING (true);

-- 3. Boards - 僅本人 CRUD
CREATE POLICY "Users can view their own boards"
  ON boards FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own boards"
  ON boards FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own boards"
  ON boards FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own boards"
  ON boards FOR DELETE
  USING (auth.uid() = user_id);

-- 4. Cards - 透過 board 的 user_id 判斷
CREATE POLICY "Users can view cards from their boards"
  ON cards FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = cards.board_id
        AND boards.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert cards into their boards"
  ON cards FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = cards.board_id
        AND boards.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update cards in their boards"
  ON cards FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = cards.board_id
        AND boards.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = cards.board_id
        AND boards.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete cards from their boards"
  ON cards FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = cards.board_id
        AND boards.user_id = auth.uid()
    )
  );

-- 5. Research Queries - 透過 board 判斷
CREATE POLICY "Users can view research queries from their boards"
  ON research_queries FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = research_queries.board_id
        AND boards.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert research queries into their boards"
  ON research_queries FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = research_queries.board_id
        AND boards.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update research queries in their boards"
  ON research_queries FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = research_queries.board_id
        AND boards.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM boards
      WHERE boards.id = research_queries.board_id
        AND boards.user_id = auth.uid()
    )
  );

-- 6. Research Results - 透過 query 的 board 判斷
CREATE POLICY "Users can view research results from their queries"
  ON research_results FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM research_queries
      JOIN boards ON boards.id = research_queries.board_id
      WHERE research_queries.id = research_results.query_id
        AND boards.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert research results"
  ON research_results FOR INSERT
  WITH CHECK (true);  -- API route 會用 service_role key

-- 7. Sources - 透過 result 的 query 的 board 判斷
CREATE POLICY "Users can view sources from their research results"
  ON sources FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM research_results
      JOIN research_queries ON research_queries.id = research_results.query_id
      JOIN boards ON boards.id = research_queries.board_id
      WHERE research_results.id = sources.result_id
        AND boards.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert sources"
  ON sources FOR INSERT
  WITH CHECK (true);  -- API route 會用 service_role key