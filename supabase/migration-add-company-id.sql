-- 為 boards 表添加 company_id 欄位
-- 在 Supabase Dashboard > SQL Editor 執行此 SQL

ALTER TABLE boards
ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE SET NULL;

-- 添加索引以提升查詢效能
CREATE INDEX IF NOT EXISTS idx_boards_company_id ON boards(company_id);

-- 查看結果
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'boards'
ORDER BY ordinal_position;
