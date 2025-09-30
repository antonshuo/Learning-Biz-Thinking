import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('cards', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('session_id').references('id').inTable('analysis_sessions').onDelete('CASCADE');
    table.enum('type', ['company_info', 'question', 'answer', 'user_note', 'ai_suggestion', 'timeline', 'comparison']).notNullable();
    table.string('title').nullable();
    table.jsonb('content').notNullable();
    table.jsonb('position').notNullable(); // {x: number, y: number}
    table.string('framework_category').nullable(); // what, why, how, who
    table.enum('created_by', ['ai', 'user']).notNullable();
    table.uuid('parent_card_id').references('id').inTable('cards').onDelete('SET NULL');
    table.jsonb('metadata').defaultTo('{}');
    table.integer('order_index').defaultTo(0);
    table.timestamps(true, true);

    table.index(['session_id']);
    table.index(['type']);
    table.index(['framework_category']);
    table.index(['created_by']);
    table.index(['parent_card_id']);
    table.index(['created_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('cards');
}