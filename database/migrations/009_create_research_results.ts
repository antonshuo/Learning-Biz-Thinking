import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('research_results', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('query_id').references('id').inTable('research_queries').onDelete('CASCADE').unique();
    table.text('answer').notNullable();
    table.text('executive_summary').nullable();
    table.jsonb('structured_data').defaultTo('{}');
    table.jsonb('key_insights').defaultTo('[]');
    table.jsonb('sources').defaultTo('[]');
    table.decimal('confidence', 3, 2).nullable(); // 0.00 to 1.00
    table.jsonb('follow_up_questions').defaultTo('[]');
    table.jsonb('related_topics').defaultTo('[]');
    table.jsonb('metadata').defaultTo('{}');
    table.timestamps(true, true);

    table.index(['query_id']);
    table.index(['confidence']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('research_results');
}