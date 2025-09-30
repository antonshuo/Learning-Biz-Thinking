export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string
          name: string
          description: string | null
          website: string | null
          industry: string | null
          founded_year: number | null
          location: string | null
          employee_count: string | null
          funding_stage: string | null
          total_funding: number | null
          last_funding_date: string | null
          yc_batch: string | null
          logo_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          website?: string | null
          industry?: string | null
          founded_year?: number | null
          location?: string | null
          employee_count?: string | null
          funding_stage?: string | null
          total_funding?: number | null
          last_funding_date?: string | null
          yc_batch?: string | null
          logo_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          website?: string | null
          industry?: string | null
          founded_year?: number | null
          location?: string | null
          employee_count?: string | null
          funding_stage?: string | null
          total_funding?: number | null
          last_funding_date?: string | null
          yc_batch?: string | null
          logo_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      boards: {
        Row: {
          id: string
          user_id: string | null
          title: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          title: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          title?: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      cards: {
        Row: {
          id: string
          board_id: string
          card_type: 'company' | 'question' | 'answer' | 'note'
          title: string
          content: Json
          position_json: Json
          width: number
          height: number
          sources_json: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          board_id: string
          card_type: 'company' | 'question' | 'answer' | 'note'
          title: string
          content: Json
          position_json: Json
          width?: number
          height?: number
          sources_json?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          board_id?: string
          card_type?: 'company' | 'question' | 'answer' | 'note'
          title?: string
          content?: Json
          position_json?: Json
          width?: number
          height?: number
          sources_json?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      research_queries: {
        Row: {
          id: string
          board_id: string
          card_id: string | null
          company_id: string | null
          question_text: string
          question_category: 'what' | 'why' | 'how' | 'who'
          status: 'pending' | 'processing' | 'completed' | 'failed'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          board_id: string
          card_id?: string | null
          company_id?: string | null
          question_text: string
          question_category: 'what' | 'why' | 'how' | 'who'
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          board_id?: string
          card_id?: string | null
          company_id?: string | null
          question_text?: string
          question_category?: 'what' | 'why' | 'how' | 'who'
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          created_at?: string
          updated_at?: string
        }
      }
      research_results: {
        Row: {
          id: string
          query_id: string
          answer: string
          executive_summary: string | null
          structured_data: Json | null
          key_insights: string[]
          confidence: number
          follow_up_questions: string[] | null
          related_topics: string[] | null
          processing_time_seconds: number | null
          created_at: string
        }
        Insert: {
          id?: string
          query_id: string
          answer: string
          executive_summary?: string | null
          structured_data?: Json | null
          key_insights: string[]
          confidence: number
          follow_up_questions?: string[] | null
          related_topics?: string[] | null
          processing_time_seconds?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          query_id?: string
          answer?: string
          executive_summary?: string | null
          structured_data?: Json | null
          key_insights?: string[]
          confidence?: number
          follow_up_questions?: string[] | null
          related_topics?: string[] | null
          processing_time_seconds?: number | null
          created_at?: string
        }
      }
      sources: {
        Row: {
          id: string
          result_id: string
          title: string
          url: string
          description: string | null
          source_type: 'website' | 'news' | 'social' | 'financial' | 'other'
          credibility_score: number
          published_date: string | null
          created_at: string
        }
        Insert: {
          id?: string
          result_id: string
          title: string
          url: string
          description?: string | null
          source_type: 'website' | 'news' | 'social' | 'financial' | 'other'
          credibility_score: number
          published_date?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          result_id?: string
          title?: string
          url?: string
          description?: string | null
          source_type?: 'website' | 'news' | 'social' | 'financial' | 'other'
          credibility_score?: number
          published_date?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}