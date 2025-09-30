import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('analysis_sessions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.uuid('company_id').references('id').inTable('companies').onDelete('CASCADE');
    table.string('title').notNullable();
    table.string('industry').nullable();
    table.text('description').nullable();
    table.enum('status', ['active', 'archived', 'shared']).defaultTo('active');
    table.jsonb('metadata').defaultTo('{}');
    table.integer('cards_count').defaultTo(0);
    table.timestamp('last_accessed_at').defaultTo(knex.fn.now());
    table.timestamps(true, true);

    table.index(['user_id']);
    table.index(['company_id']);
    table.index(['status']);
    table.index(['last_accessed_at']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('analysis_sessions');
}