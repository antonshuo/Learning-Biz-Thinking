-- Initial database setup for Startup Research Platform
-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create custom types
CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'disabled');
CREATE TYPE company_stage AS ENUM ('pre_seed', 'seed', 'series_a', 'series_b', 'series_c', 'series_d', 'ipo', 'acquired');
CREATE TYPE funding_round_type AS ENUM ('pre_seed', 'seed', 'series_a', 'series_b', 'series_c', 'series_d', 'ipo', 'acquisition');
CREATE TYPE session_status AS ENUM ('active', 'archived', 'shared');
CREATE TYPE card_type AS ENUM ('company_info', 'question', 'answer', 'user_note', 'ai_suggestion', 'timeline', 'comparison');
CREATE TYPE creator_type AS ENUM ('ai', 'user');
CREATE TYPE framework_category AS ENUM ('what', 'why', 'how', 'who');
CREATE TYPE query_status AS ENUM ('pending', 'in_progress', 'completed', 'failed');

-- Create indexes for better performance
-- These will be created by migrations

-- Full-text search setup (commented out, will be created by migrations)
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS companies_search_idx ON companies USING gin(to_tsvector('english', name || ' ' || COALESCE(description, '')));
-- CREATE INDEX CONCURRENTLY IF NOT EXISTS question_templates_search_idx ON question_templates USING gin(to_tsvector('english', question || ' ' || COALESCE(description, '')));

-- Performance optimization
-- Enable shared_preload_libraries for pg_stat_statements
-- This should be done in postgresql.conf:
-- shared_preload_libraries = 'pg_stat_statements'

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Grant necessary permissions
-- Note: This assumes a user named 'app_user' for the application
-- In production, create a specific user with limited permissions

-- CREATE USER app_user WITH PASSWORD 'secure_password';
-- GRANT CONNECT ON DATABASE startup_research TO app_user;
-- GRANT USAGE ON SCHEMA public TO app_user;
-- GRANT CREATE ON SCHEMA public TO app_user;