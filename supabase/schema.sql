-- 新創分析研究平台 - Supabase Schema
-- 執行方式：在 Supabase Dashboard > SQL Editor 貼上並執行

-- 1. Companies 表（公開讀取）
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  website TEXT,
  industry TEXT,
  founded_year INTEGER,
  location TEXT,
  employee_count TEXT,
  funding_stage TEXT,
  total_funding BIGINT,
  last_funding_date TIMESTAMPTZ,
  yc_batch TEXT,
  logo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_companies_name ON companies(name);
CREATE INDEX IF NOT EXISTS idx_companies_industry ON companies(industry);
CREATE INDEX IF NOT EXISTS idx_companies_yc_batch ON companies(yc_batch);

-- 2. Boards 表（使用者專屬）
CREATE TABLE IF NOT EXISTS boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_boards_user_id ON boards(user_id);

-- 3. Cards 表（卡片資料）
CREATE TABLE IF NOT EXISTS cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  card_type TEXT NOT NULL CHECK (card_type IN ('company', 'question', 'answer', 'note')),
  title TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  position_json JSONB NOT NULL DEFAULT '{"x": 0, "y": 0}'::jsonb,
  width INTEGER DEFAULT 300,
  height INTEGER DEFAULT 200,
  sources_json JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cards_board_id ON cards(board_id);
CREATE INDEX IF NOT EXISTS idx_cards_card_type ON cards(card_type);

-- 4. Research Queries 表（調研請求）
CREATE TABLE IF NOT EXISTS research_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  card_id UUID REFERENCES cards(id) ON DELETE SET NULL,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  question_text TEXT NOT NULL,
  question_category TEXT NOT NULL CHECK (question_category IN ('what', 'why', 'how', 'who')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_research_queries_board_id ON research_queries(board_id);
CREATE INDEX IF NOT EXISTS idx_research_queries_status ON research_queries(status);

-- 5. Research Results 表（調研結果）
CREATE TABLE IF NOT EXISTS research_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID NOT NULL REFERENCES research_queries(id) ON DELETE CASCADE,
  answer TEXT NOT NULL,
  executive_summary TEXT,
  structured_data JSONB,
  key_insights TEXT[] DEFAULT ARRAY[]::TEXT[],
  confidence DECIMAL(3, 2) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  follow_up_questions TEXT[],
  related_topics TEXT[],
  processing_time_seconds INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_research_results_query_id ON research_results(query_id);

-- 6. Sources 表（資料來源）
CREATE TABLE IF NOT EXISTS sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  result_id UUID NOT NULL REFERENCES research_results(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('website', 'news', 'social', 'financial', 'other')),
  credibility_score DECIMAL(3, 2) NOT NULL CHECK (credibility_score >= 0 AND credibility_score <= 1),
  published_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sources_result_id ON sources(result_id);

-- 7. Updated_at 觸發器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_boards_updated_at BEFORE UPDATE ON boards FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_cards_updated_at BEFORE UPDATE ON cards FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_research_queries_updated_at BEFORE UPDATE ON research_queries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();