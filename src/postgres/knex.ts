import _knex from "knex";
import knexConfig from "#config/knex/knexfile.js";

const knex = _knex(knexConfig);
export default knex;

export const migrate = {
    latest: async () => {
        await knex.migrate.latest();
    },
    rollback: async () => {
        await knex.migrate.rollback();
    },
    down: async (name?: string) => {
        await knex.migrate.down({ name });
    },
    up: async (name?: string) => {
        await knex.migrate.up({ name });
    },
    list: async () => {
        await knex.migrate.list();
    },
    make: async (name: string) => {
        if (!name) {
            console.error("Please provide a migration name");
            process.exit(1);
        }
        console.log(await knex.migrate.make(name, { extension: "js" }));
    },
};
