/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function up(knex) {
    return knex.schema.createTable("tariffs", (table) => {
        table.increments("id").primary();
        table.string("warehouse_name").notNullable();
        table.string("geo_name").notNullable();
        table.string("box_delivery_base").nullable();
        table.string("box_delivery_coef_expr").nullable();
        table.string("box_delivery_liter").nullable();
        table.string("box_delivery_marketplace_base").nullable();
        table.string("box_delivery_marketplace_coef_expr").nullable();
        table.string("box_delivery_marketplace_liter").nullable();
        table.string("box_storage_base").nullable();
        table.string("box_storage_coef_expr").nullable();
        table.string("box_storage_liter").nullable();
        table.date("date").notNullable();
        table.timestamp("created_at").defaultTo(knex.fn.now());
        table.timestamp("updated_at").defaultTo(knex.fn.now());

        table.index(["date"]);
        table.index(["warehouse_name"]);
        table.index(["geo_name"]);
        table.index(["warehouse_name", "date"]);
        table.unique(["warehouse_name", "date"]);
    });
}

/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function down(knex) {
    return knex.schema.dropTable("tariffs");
}
