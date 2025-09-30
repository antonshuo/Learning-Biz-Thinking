import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('funding_rounds', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('company_id').references('id').inTable('companies').onDelete('CASCADE');
    table.enum('round_type', ['pre_seed', 'seed', 'series_a', 'series_b', 'series_c', 'series_d', 'ipo', 'acquisition']).notNullable();
    table.bigInteger('amount').nullable(); // Amount in cents
    table.string('currency', 3).defaultTo('USD');
    table.date('funding_date').nullable();
    table.jsonb('investors').defaultTo('[]');
    table.string('lead_investor').nullable();
    table.text('announcement_url').nullable();
    table.jsonb('metadata').defaultTo('{}');
    table.timestamps(true, true);

    table.index(['company_id']);
    table.index(['round_type']);
    table.index(['funding_date']);
    table.index(['amount']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTable('funding_rounds');
}