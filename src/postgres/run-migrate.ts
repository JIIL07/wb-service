import { migrate } from "#postgres/knex.js";

migrate
    .latest()
    .then(() => process.exit(0))
    .catch((e) => {
        console.error(e);
        process.exit(1);
    });
