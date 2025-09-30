-- 修復 boards 表約束問題
-- 在 Supabase Dashboard > SQL Editor 執行此 SQL

-- 1. 刪除 user_id 外鍵約束（允許 demo 用戶）
ALTER TABLE boards
DROP CONSTRAINT IF EXISTS boards_user_id_fkey;

-- 2. 將 user_id 改為可選
ALTER TABLE boards
ALTER COLUMN user_id DROP NOT NULL;

-- 3. 重新載入 PostgREST schema cache
NOTIFY pgrst, 'reload schema';

-- 4. 驗證結果
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'boards'
ORDER BY ordinal_position;
