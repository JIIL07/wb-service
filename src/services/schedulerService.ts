import * as cron from "node-cron";
import { WBService } from "#services/wbService.js";
import { GoogleSheetsService } from "#services/googleSheetsService.js";
import env from "#config/env/env.js";
import log4js from "log4js";

const logger = log4js.getLogger("SchedulerService");

export class SchedulerService {
    private wbService: WBService;
    private googleSheetsService: GoogleSheetsService;
    private syncTask?: cron.ScheduledTask;

    constructor() {
        this.wbService = new WBService();
        this.googleSheetsService = new GoogleSheetsService();
    }

    async start(): Promise<void> {
        if (!env.SCHEDULER_ENABLED) {
            logger.info("Scheduler is disabled");
            return;
        }

        logger.info("Starting scheduler...");

        try {
            logger.info("Google Sheets will be initialized automatically");
        } catch (error) {
            logger.warn("Google Sheets initialization failed, continuing without it:", error instanceof Error ? error.message : String(error));
        }

        const syncInterval = env.TARIFFS_UPDATE_INTERVAL || env.GOOGLE_SHEETS_UPDATE_INTERVAL || "0 * * * *";
        this.syncTask = this.createScheduledTask(syncInterval, "tariffs and Google Sheets sync", async () => {
            await this.wbService.updateTariffs();
            await this.syncGoogleSheetsWithLatestTariffs();
        });

        this.syncTask.start();

        logger.info(`Scheduler started with sync interval: ${syncInterval}`);

        await this.googleSheetsService.waitReady();
        await this.runInitialUpdate();
    }

    stop(): void {
        if (this.syncTask) {
            this.syncTask.stop();
            logger.info("Sync task stopped");
        }

        logger.info("Scheduler stopped");
    }

    private createScheduledTask(interval: string, taskName: string, taskFn: () => Promise<void>): cron.ScheduledTask {
        return cron.schedule(
            interval,
            async () => {
                try {
                    logger.info(`Running ${taskName} task...`);
                    await taskFn();
                    logger.info(`${taskName} task completed successfully`);
                } catch (error) {
                    logger.error(`Error in ${taskName} task:`, error);
                }
            },
            {
                scheduled: false,
            },
        );
    }

    private async runInitialUpdate(): Promise<void> {
        try {
            logger.info("Running initial update...");

            await this.wbService.updateTariffs();
            await this.syncGoogleSheetsWithLatestTariffs();

            logger.info("Initial update completed successfully");
        } catch (error) {
            logger.error("Error in initial update:", error);
        }
    }

    async updateTariffs(): Promise<void> {
        try {
            logger.info("Manual tariffs update started...");
            await this.wbService.updateTariffs();
            logger.info("Manual tariffs update completed successfully");
        } catch (error) {
            logger.error("Error in manual tariffs update:", error);
            throw error;
        }
    }

    async updateGoogleSheets(): Promise<void> {
        try {
            logger.info("Manual Google Sheets update started...");
            await this.syncGoogleSheetsWithLatestTariffs();
            logger.info("Manual Google Sheets update completed successfully");
        } catch (error) {
            logger.error("Error in manual Google Sheets update:", error);
            throw error;
        }
    }

    getGoogleSheetsIds(): string[] {
        return this.googleSheetsService.getSpreadsheetIds();
    }

    private async syncGoogleSheetsWithLatestTariffs(): Promise<void> {
        const latestTariffs = await this.wbService.getLatestTariffs();
        if (latestTariffs.length > 0) {
            await this.googleSheetsService.updateTariffsInSheets(latestTariffs);
            return;
        }

        logger.warn("No tariffs found to update in Google Sheets");
    }
}
