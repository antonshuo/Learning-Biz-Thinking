/**
 * 種子資料：知名新創公司
 * 用於在資料庫為空時填充初始數據
 */

export interface SeedCompany {
  name: string
  description: string
  website: string
  industry: string
  yc_batch: string
  location: string
  founded_year: number
}

export const SEED_COMPANIES: SeedCompany[] = [
  // AI & Machine Learning
  {
    name: 'OpenAI',
    description: 'AI research and deployment company, creators of ChatGPT and GPT-4',
    website: 'https://openai.com',
    industry: 'Artificial Intelligence',
    yc_batch: 'W16',
    location: 'San Francisco, CA',
    founded_year: 2015,
  },
  {
    name: 'Anthropic',
    description: 'AI safety and research company, creators of Claude AI assistant',
    website: 'https://anthropic.com',
    industry: 'Artificial Intelligence',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2021,
  },
  {
    name: 'Perplexity AI',
    description: 'AI-powered search engine and conversational answer engine',
    website: 'https://perplexity.ai',
    industry: 'Artificial Intelligence',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2022,
  },
  {
    name: 'Replit',
    description: 'Collaborative browser-based IDE with AI coding assistant',
    website: 'https://replit.com',
    industry: 'Developer Tools',
    yc_batch: 'S18',
    location: 'San Francisco, CA',
    founded_year: 2016,
  },
  {
    name: 'Scale AI',
    description: 'Data platform for AI, provides training data for machine learning models',
    website: 'https://scale.com',
    industry: 'Machine Learning',
    yc_batch: 'S16',
    location: 'San Francisco, CA',
    founded_year: 2016,
  },

  // Fintech
  {
    name: 'Stripe',
    description: 'Payment processing platform for internet businesses',
    website: 'https://stripe.com',
    industry: 'Fintech',
    yc_batch: 'S09',
    location: 'San Francisco, CA',
    founded_year: 2010,
  },
  {
    name: 'Brex',
    description: 'Corporate credit cards and cash management for startups',
    website: 'https://brex.com',
    industry: 'Fintech',
    yc_batch: 'W17',
    location: 'San Francisco, CA',
    founded_year: 2017,
  },
  {
    name: 'Mercury',
    description: 'Banking built for startups and growing businesses',
    website: 'https://mercury.com',
    industry: 'Banking',
    yc_batch: 'S17',
    location: 'San Francisco, CA',
    founded_year: 2017,
  },
  {
    name: 'Ramp',
    description: 'Corporate card and spend management platform',
    website: 'https://ramp.com',
    industry: 'Fintech',
    yc_batch: 'W19',
    location: 'New York, NY',
    founded_year: 2019,
  },

  // EdTech & Productivity
  {
    name: 'Duolingo',
    description: 'Language learning platform with gamification',
    website: 'https://duolingo.com',
    industry: 'Education',
    yc_batch: 'S11',
    location: 'Pittsburgh, PA',
    founded_year: 2011,
  },
  {
    name: 'Lambda School (Bloom Institute)',
    description: 'Income share agreement based coding bootcamp',
    website: 'https://lambdaschool.com',
    industry: 'Education',
    yc_batch: 'S17',
    location: 'San Francisco, CA',
    founded_year: 2017,
  },
  {
    name: 'Notion',
    description: 'All-in-one workspace for notes, docs, and project management',
    website: 'https://notion.so',
    industry: 'Productivity',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2016,
  },
  {
    name: 'Heptabase',
    description: 'Visual note-taking tool for deep thinking and learning',
    website: 'https://heptabase.com',
    industry: 'Productivity',
    yc_batch: 'Non-YC',
    location: 'Remote',
    founded_year: 2021,
  },

  // Marketplace & E-commerce
  {
    name: 'Airbnb',
    description: 'Online marketplace for lodging and tourism experiences',
    website: 'https://airbnb.com',
    industry: 'Marketplace',
    yc_batch: 'W09',
    location: 'San Francisco, CA',
    founded_year: 2008,
  },
  {
    name: 'DoorDash',
    description: 'Food delivery platform connecting customers with local restaurants',
    website: 'https://doordash.com',
    industry: 'Food Delivery',
    yc_batch: 'S13',
    location: 'San Francisco, CA',
    founded_year: 2013,
  },
  {
    name: 'Instacart',
    description: 'Grocery delivery and pickup service',
    website: 'https://instacart.com',
    industry: 'E-commerce',
    yc_batch: 'S12',
    location: 'San Francisco, CA',
    founded_year: 2012,
  },

  // Healthcare
  {
    name: 'Gusto',
    description: 'Payroll, benefits, and HR management for small businesses',
    website: 'https://gusto.com',
    industry: 'HR Tech',
    yc_batch: 'W12',
    location: 'San Francisco, CA',
    founded_year: 2011,
  },
  {
    name: 'Oscar Health',
    description: 'Health insurance company built around technology',
    website: 'https://hioscar.com',
    industry: 'Healthcare',
    yc_batch: 'Non-YC',
    location: 'New York, NY',
    founded_year: 2012,
  },

  // DevTools & Infrastructure
  {
    name: 'GitLab',
    description: 'DevOps platform for software development and deployment',
    website: 'https://gitlab.com',
    industry: 'Developer Tools',
    yc_batch: 'W15',
    location: 'Remote',
    founded_year: 2014,
  },
  {
    name: 'Vercel',
    description: 'Cloud platform for frontend developers, creators of Next.js',
    website: 'https://vercel.com',
    industry: 'Developer Tools',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2015,
  },
  {
    name: 'PlanetScale',
    description: 'Serverless MySQL database platform',
    website: 'https://planetscale.com',
    industry: 'Infrastructure',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2018,
  },
  {
    name: 'Supabase',
    description: 'Open source Firebase alternative with PostgreSQL',
    website: 'https://supabase.com',
    industry: 'Infrastructure',
    yc_batch: 'S20',
    location: 'San Francisco, CA',
    founded_year: 2020,
  },

  // Climate & Sustainability
  {
    name: 'Watershed',
    description: 'Enterprise carbon management and climate platform',
    website: 'https://watershed.com',
    industry: 'Climate',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2019,
  },
  {
    name: 'Impossible Foods',
    description: 'Plant-based meat alternatives',
    website: 'https://impossiblefoods.com',
    industry: 'Food Technology',
    yc_batch: 'Non-YC',
    location: 'Redwood City, CA',
    founded_year: 2011,
  },

  // SaaS & B2B
  {
    name: 'Figma',
    description: 'Collaborative interface design tool',
    website: 'https://figma.com',
    industry: 'Design Tools',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2012,
  },
  {
    name: 'Airtable',
    description: 'Low-code platform for building collaborative apps',
    website: 'https://airtable.com',
    industry: 'Productivity',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2012,
  },
  {
    name: 'Linear',
    description: 'Issue tracking tool for software teams',
    website: 'https://linear.app',
    industry: 'Project Management',
    yc_batch: 'Non-YC',
    location: 'San Francisco, CA',
    founded_year: 2019,
  },
  {
    name: 'Loom',
    description: 'Video messaging for work',
    website: 'https://loom.com',
    industry: 'Communication',
    yc_batch: 'W16',
    location: 'San Francisco, CA',
    founded_year: 2015,
  },
]
