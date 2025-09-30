import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('company_views', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.uuid('company_id').references('id').inTable('companies').onDelete('CASCADE');
    table.timestamp('viewed_at').defaultTo(knex.fn.now());
    table.timestamps(true, true);

    table.unique(['user_id', 'company_id']);
    table.index(['user_id']);
    table.index(['company_id']);
    table.index(['viewed_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('company_views');
}