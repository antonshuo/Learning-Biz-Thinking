import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkAirbnb() {
  const { data, error } = await supabase
    .from('yc_companies')
    .select('id, name, website, description, yc_batch')
    .eq('name', 'Airbnb')
    .single()

  if (error) {
    console.error('Error:', error)
  } else {
    console.log('Airbnb data:', JSON.stringify(data, null, 2))
  }
}

checkAirbnb()
