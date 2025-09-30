// User Types
export interface User {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: 'user' | 'admin';
  status: 'active' | 'inactive' | 'disabled';
  email_verified_at?: Date;
  last_login_at?: Date;
  preferences: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

// Company Types
export interface Company {
  id: string;
  name: string;
  description?: string;
  industry?: string;
  founded_year?: number;
  website?: string;
  logo_url?: string;
  headquarters?: string;
  employee_count?: number;
  ticker_symbol?: string;
  company_stage?: CompanyStage;
  tags: string[];
  social_links: Record<string, string>;
  metadata: Record<string, any>;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export type CompanyStage = 'pre_seed' | 'seed' | 'series_a' | 'series_b' | 'series_c' | 'series_d' | 'ipo' | 'acquired';

export interface SearchCompaniesRequest {
  industry?: string;
  funding_stage?: CompanyStage[];
  founded_after?: number;
  founded_before?: number;
  employee_count_min?: number;
  employee_count_max?: number;
  headquarters?: string[];
  limit?: number;
  offset?: number;
}

export interface SearchCompaniesResponse {
  companies: Company[];
  total: number;
  pagination: {
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

// Funding Types
export interface FundingRound {
  id: string;
  company_id: string;
  round_type: FundingRoundType;
  amount?: number; // in cents
  currency: string;
  funding_date?: Date;
  investors: string[];
  lead_investor?: string;
  announcement_url?: string;
  metadata: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export type FundingRoundType = 'pre_seed' | 'seed' | 'series_a' | 'series_b' | 'series_c' | 'series_d' | 'ipo' | 'acquisition';

// Founder Types
export interface Founder {
  id: string;
  company_id: string;
  name: string;
  title?: string;
  bio?: string;
  linkedin_url?: string;
  twitter_url?: string;
  image_url?: string;
  previous_experience: any[];
  education: any[];
  is_current: boolean;
  order_index: number;
  created_at: Date;
  updated_at: Date;
}

// Analysis Session Types
export interface AnalysisSession {
  id: string;
  user_id: string;
  company_id: string;
  title: string;
  industry?: string;
  description?: string;
  status: 'active' | 'archived' | 'shared';
  metadata: Record<string, any>;
  cards_count: number;
  last_accessed_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateSessionRequest {
  company_id: string;
  title?: string;
  industry?: string;
  description?: string;
}

// Question Template Types
export interface QuestionTemplate {
  id: string;
  category: FrameworkCategory;
  question: string;
  description?: string;
  order_index: number;
  is_active: boolean;
  metadata: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export type FrameworkCategory = 'what' | 'why' | 'how' | 'who';

// Card Types
export interface Card {
  id: string;
  session_id: string;
  type: CardType;
  title?: string;
  content: Record<string, any>;
  position: { x: number; y: number };
  framework_category?: FrameworkCategory;
  created_by: 'ai' | 'user';
  parent_card_id?: string;
  metadata: Record<string, any>;
  order_index: number;
  created_at: Date;
  updated_at: Date;
}

export type CardType = 'company_info' | 'question' | 'answer' | 'user_note' | 'ai_suggestion' | 'timeline' | 'comparison';

export interface CreateCardRequest {
  session_id: string;
  type: CardType;
  title?: string;
  content: Record<string, any>;
  position?: { x: number; y: number };
  framework_category?: FrameworkCategory;
  parent_card_id?: string;
}

export interface UpdateCardRequest {
  title?: string;
  content?: Record<string, any>;
  position?: { x: number; y: number };
  framework_category?: FrameworkCategory;
}

// Research Types
export interface ResearchQuery {
  id: string;
  session_id: string;
  user_id: string;
  question_id?: string;
  company_id: string;
  custom_question?: string;
  parent_query_id?: string;
  status: QueryStatus;
  sources_config: ResearchSourcesConfig;
  started_at?: Date;
  completed_at?: Date;
  processing_time_seconds?: number;
  error_message?: string;
  created_at: Date;
  updated_at: Date;
}

export type QueryStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export interface ResearchSourcesConfig {
  web_search?: boolean;
  company_website?: boolean;
  news_apis?: boolean;
  financial_data?: boolean;
  social_media?: boolean;
}

export interface ResearchResult {
  id: string;
  query_id: string;
  answer: string;
  executive_summary?: string;
  structured_data: Record<string, any>;
  key_insights: string[];
  sources: Source[];
  confidence?: number; // 0.00 to 1.00
  follow_up_questions: string[];
  related_topics: string[];
  metadata: Record<string, any>;
  created_at: Date;
  updated_at: Date;
}

export interface Source {
  title: string;
  url: string;
  description: string;
  source_type: 'website' | 'news' | 'report' | 'social' | 'financial';
  published_date?: Date;
  credibility_score: number;
}

export interface ResearchRequest {
  session_id: string;
  question_id?: string;
  company_id: string;
  custom_question?: string;
  research_depth?: 'basic' | 'deep';
  sources?: ResearchSourcesConfig;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
  pagination?: {
    limit: number;
    offset: number;
    total: number;
    hasMore: boolean;
  };
}

export interface PaginationParams {
  limit?: number;
  offset?: number;
}

// Error Types
export interface ApiError {
  message: string;
  code?: string;
  statusCode: number;
  details?: any;
}

// Express Request Extensions
export interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: string;
  };
}

// Validation Schemas
export interface ValidationError {
  field: string;
  message: string;
  type: string;
}