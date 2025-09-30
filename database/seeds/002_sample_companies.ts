import type { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  // Deletes ALL existing entries
  await knex('companies').del();

  // Sample companies for demonstration
  const companies = [
    {
      id: knex.raw('gen_random_uuid()'),
      name: 'Stripe',
      description: 'Online payment processing platform for businesses of all sizes',
      industry: 'fintech',
      founded_year: 2010,
      website: 'https://stripe.com',
      headquarters: 'San Francisco, CA',
      employee_count: 4000,
      company_stage: 'series_d',
      tags: JSON.stringify(['payments', 'fintech', 'developer-tools', 'saas']),
      social_links: JSON.stringify({
        twitter: 'https://twitter.com/stripe',
        linkedin: 'https://linkedin.com/company/stripe'
      })
    },
    {
      id: knex.raw('gen_random_uuid()'),
      name: 'Figma',
      description: 'Collaborative interface design tool',
      industry: 'design-software',
      founded_year: 2012,
      website: 'https://figma.com',
      headquarters: 'San Francisco, CA',
      employee_count: 800,
      company_stage: 'series_c',
      tags: JSON.stringify(['design', 'collaboration', 'saas', 'creative-tools']),
      social_links: JSON.stringify({
        twitter: 'https://twitter.com/figma',
        linkedin: 'https://linkedin.com/company/figma'
      })
    },
    {
      id: knex.raw('gen_random_uuid()'),
      name: 'Notion',
      description: 'All-in-one workspace for notes, tasks, wikis, and databases',
      industry: 'productivity-software',
      founded_year: 2016,
      website: 'https://notion.so',
      headquarters: 'San Francisco, CA',
      employee_count: 300,
      company_stage: 'series_c',
      tags: JSON.stringify(['productivity', 'collaboration', 'knowledge-management', 'saas']),
      social_links: JSON.stringify({
        twitter: 'https://twitter.com/notionhq',
        linkedin: 'https://linkedin.com/company/notion-so'
      })
    },
    {
      id: knex.raw('gen_random_uuid()'),
      name: 'Discord',
      description: 'Voice, video and text communication service for communities',
      industry: 'communication',
      founded_year: 2012,
      website: 'https://discord.com',
      headquarters: 'San Francisco, CA',
      employee_count: 600,
      company_stage: 'series_h',
      tags: JSON.stringify(['communication', 'gaming', 'communities', 'voice-chat']),
      social_links: JSON.stringify({
        twitter: 'https://twitter.com/discord',
        linkedin: 'https://linkedin.com/company/discord'
      })
    },
    {
      id: knex.raw('gen_random_uuid()'),
      name: 'Canva',
      description: 'Online graphic design platform for non-designers',
      industry: 'design-software',
      founded_year: 2012,
      website: 'https://canva.com',
      headquarters: 'Sydney, Australia',
      employee_count: 2500,
      company_stage: 'series_a',
      tags: JSON.stringify(['design', 'graphics', 'templates', 'saas']),
      social_links: JSON.stringify({
        twitter: 'https://twitter.com/canva',
        linkedin: 'https://linkedin.com/company/canva'
      })
    }
  ];

  await knex('companies').insert(companies);
}