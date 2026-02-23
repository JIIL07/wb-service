import http from "http";
import knex from "#postgres/knex.js";
import { migrate } from "#postgres/knex.js";
import { SchedulerService } from "#services/schedulerService.js";
import log4js from "#config/log4js.js";
import env from "#config/env/env.js";

const logger = log4js.getLogger("App");
const APP_PORT = env.APP_PORT ?? 3000;

async function verifyDbConnection(): Promise<void> {
    await knex.raw("SELECT 1");
}

function createHealthServer(): http.Server {
    return http.createServer(async (req, res) => {
        if (req.method === "GET" && req.url === "/health") {
            try {
                await knex.raw("SELECT 1");
                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ status: "ok" }));
            } catch {
                res.writeHead(503, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ status: "error" }));
            }
        } else {
            res.writeHead(404);
            res.end();
        }
    });
}

async function main() {
    try {
        logger.info("Starting WB Tariffs Service...");

        logger.info("Verifying database connection...");
        await verifyDbConnection();
        logger.info("Database connection verified");

        logger.info("Running database migrations...");
        await migrate.latest();
        logger.info("Database migrations completed");

        const healthServer = createHealthServer();
        healthServer.listen(APP_PORT, () => {
            logger.info(`Health server listening on port ${APP_PORT}`);
        });

        const scheduler = new SchedulerService();
        await scheduler.start();

        logger.info("WB Tariffs Service started successfully");

        process.on("SIGINT", () => {
            logger.info("Received SIGINT, shutting down gracefully...");
            healthServer.close();
            scheduler.stop();
            process.exit(0);
        });

        process.on("SIGTERM", () => {
            logger.info("Received SIGTERM, shutting down gracefully...");
            healthServer.close();
            scheduler.stop();
            process.exit(0);
        });
    } catch (error) {
        logger.error("Error starting application:", error);
        process.exit(1);
    }
}

main();
