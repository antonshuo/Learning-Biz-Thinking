import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('founders', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('company_id').references('id').inTable('companies').onDelete('CASCADE');
    table.string('name').notNullable();
    table.string('title').nullable();
    table.text('bio').nullable();
    table.string('linkedin_url').nullable();
    table.string('twitter_url').nullable();
    table.string('image_url').nullable();
    table.jsonb('previous_experience').defaultTo('[]');
    table.jsonb('education').defaultTo('[]');
    table.boolean('is_current').defaultTo(true);
    table.integer('order_index').defaultTo(0);
    table.timestamps(true, true);

    table.index(['company_id']);
    table.index(['name']);
    table.index(['is_current']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('founders');
}