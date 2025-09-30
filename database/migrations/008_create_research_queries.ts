import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('research_queries', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('session_id').references('id').inTable('analysis_sessions').onDelete('CASCADE');
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.uuid('question_id').references('id').inTable('question_templates').onDelete('SET NULL');
    table.uuid('company_id').references('id').inTable('companies').onDelete('CASCADE');
    table.text('custom_question').nullable();
    table.uuid('parent_query_id').references('id').inTable('research_queries').onDelete('SET NULL');
    table.enum('status', ['pending', 'in_progress', 'completed', 'failed']).defaultTo('pending');
    table.jsonb('sources_config').defaultTo('{}');
    table.timestamp('started_at').nullable();
    table.timestamp('completed_at').nullable();
    table.integer('processing_time_seconds').nullable();
    table.text('error_message').nullable();
    table.timestamps(true, true);

    table.index(['session_id']);
    table.index(['user_id']);
    table.index(['company_id']);
    table.index(['status']);
    table.index(['parent_query_id']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('research_queries');
}