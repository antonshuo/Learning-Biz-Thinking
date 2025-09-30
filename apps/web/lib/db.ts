import { createClient } from '@supabase/supabase-js'

// For Supabase
export function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase environment variables')
  }

  return createClient(supabaseUrl, supabaseKey)
}

// For direct PostgreSQL (Neon, etc.)
export async function query<T = any>(
  sql: string,
  params: any[] = []
): Promise<T[]> {
  // This is a placeholder for direct PostgreSQL connection
  // You can use `pg` or Neon's serverless driver here
  throw new Error('Direct PostgreSQL not implemented yet. Use Supabase client.')
}

// Helper to check if we're using Supabase or direct connection
export const useSupabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)