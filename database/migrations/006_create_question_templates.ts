import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('question_templates', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.enum('category', ['what', 'why', 'how', 'who']).notNullable();
    table.text('question').notNullable();
    table.text('description').nullable();
    table.integer('order_index').notNullable();
    table.boolean('is_active').defaultTo(true);
    table.jsonb('metadata').defaultTo('{}');
    table.timestamps(true, true);

    table.index(['category']);
    table.index(['order_index']);
    table.index(['is_active']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('question_templates');
}