import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('companies', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name').notNullable();
    table.text('description').nullable();
    table.string('industry').nullable();
    table.integer('founded_year').nullable();
    table.string('website').nullable();
    table.string('logo_url').nullable();
    table.string('headquarters').nullable();
    table.integer('employee_count').nullable();
    table.string('ticker_symbol').nullable();
    table.enum('company_stage', ['pre_seed', 'seed', 'series_a', 'series_b', 'series_c', 'series_d', 'ipo', 'acquired']).nullable();
    table.jsonb('tags').defaultTo('[]');
    table.jsonb('social_links').defaultTo('{}');
    table.jsonb('metadata').defaultTo('{}');
    table.boolean('is_active').defaultTo(true);
    table.timestamps(true, true);

    table.index(['name']);
    table.index(['industry']);
    table.index(['founded_year']);
    table.index(['company_stage']);
    table.index(['is_active']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('companies');
}