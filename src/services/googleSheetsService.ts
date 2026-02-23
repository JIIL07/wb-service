import { google, sheets_v4 } from "googleapis";
import { TariffRecord } from "#types/wb.js";
import { parseCoefficient } from "#utils/coefficient.js";
import env from "#config/env/env.js";
import log4js from "log4js";

const logger = log4js.getLogger("GoogleSheetsService");

export class GoogleSheetsService {
    private sheets: sheets_v4.Sheets | null = null;
    private spreadsheetIds: string[] = [];
    private initialized = false;
    private initPromise: Promise<void>;

    constructor() {
        this.initPromise = this.initializeGoogleSheets();
    }

    async waitReady(): Promise<void> {
        await this.initPromise;
    }

    private async initializeGoogleSheets(): Promise<void> {
        try {
            const auth = new google.auth.GoogleAuth({
                keyFile: env.GOOGLE_SHEETS_CREDENTIALS_PATH,
                scopes: ["https://www.googleapis.com/auth/spreadsheets"],
            });

            this.sheets = google.sheets({ version: "v4", auth });
            this.initialized = true;
            logger.info("Google Sheets API initialized successfully");

            await this.loadAndValidateSpreadsheetIds();
        } catch (error) {
            logger.error("Error initializing Google Sheets API:", error);
            logger.warn("Continuing without Google Sheets integration");
        }
    }

    private async loadAndValidateSpreadsheetIds(): Promise<void> {
        if (!this.sheets) return;
        try {
            const envIds = (env.GOOGLE_SHEETS_SPREADSHEET_IDS || "")
                .split(",")
                .filter((id: string) => id.length > 0)
                .map((id: string) => id.trim());

            if (envIds.length === 0) {
                logger.warn("No spreadsheet IDs configured in GOOGLE_SHEETS_SPREADSHEET_IDS");
                return;
            }

            logger.info(`Loading and validating ${envIds.length} spreadsheet IDs...`);

            const validIds: string[] = [];

            for (const id of envIds) {
                try {
                    await this.sheets.spreadsheets.get({ spreadsheetId: id });
                    await this.ensureStocksCoefsSheet(id);
                    validIds.push(id);
                    logger.info(`✓ Spreadsheet ${id} is accessible`);
                } catch (error) {
                    logger.warn(`✗ Spreadsheet ${id} is not accessible:`, error instanceof Error ? error.message : String(error));
                }
            }

            this.spreadsheetIds = validIds;

            if (validIds.length === 0) {
                logger.error("No accessible spreadsheets found!");
            } else {
                logger.info(`Successfully validated ${validIds.length} out of ${envIds.length} spreadsheets`);
            }
        } catch (error) {
            logger.error("Error loading and validating spreadsheet IDs:", error);
            throw error;
        }
    }

    async updateTariffsInSheets(tariffs: TariffRecord[]): Promise<void> {
        try {
            if (!this.initialized || !this.sheets) {
                logger.warn("Google Sheets API not initialized, skipping update");
                return;
            }

            if (this.spreadsheetIds.length === 0) {
                logger.warn("No spreadsheet IDs configured, skipping update");
                return;
            }

            logger.info(`Updating tariffs in ${this.spreadsheetIds.length} spreadsheets...`);

            const updatePromises = this.spreadsheetIds.map((id) => this.updateSingleSpreadsheet(id, tariffs));
            await Promise.all(updatePromises);

            logger.info("All spreadsheets updated successfully");
        } catch (error) {
            logger.error("Error updating spreadsheets:", error);
            throw error;
        }
    }

    private async updateSingleSpreadsheet(spreadsheetId: string, tariffs: TariffRecord[]): Promise<void> {
        try {
            const sortedTariffs = [...tariffs].sort((a, b) => {
                const coefA = this.getPrimaryCoefficientValue(a);
                const coefB = this.getPrimaryCoefficientValue(b);

                if (coefA !== coefB) {
                    return coefA - coefB;
                }

                return a.warehouse_name.localeCompare(b.warehouse_name);
            });

            const values = [
                [
                    "Склад",
                    "Регион",
                    "Доставка базовая",
                    "Доставка коэф",
                    "Доставка литр",
                    "Маркетплейс базовая",
                    "Маркетплейс коэф",
                    "Маркетплейс литр",
                    "Хранение базовая",
                    "Хранение коэф",
                    "Хранение литр",
                    "Дата",
                ],
            ];

            sortedTariffs.forEach((tariff) => {
                values.push([
                    tariff.warehouse_name,
                    tariff.geo_name,
                    tariff.box_delivery_base,
                    tariff.box_delivery_coef_expr,
                    tariff.box_delivery_liter,
                    tariff.box_delivery_marketplace_base,
                    tariff.box_delivery_marketplace_coef_expr,
                    tariff.box_delivery_marketplace_liter,
                    tariff.box_storage_base,
                    tariff.box_storage_coef_expr,
                    tariff.box_storage_liter,
                    tariff.date,
                ]);
            });

            await this.sheets!.spreadsheets.values.clear({
                spreadsheetId,
                range: "stocks_coefs!A:L",
            });

            await this.sheets!.spreadsheets.values.update({
                spreadsheetId,
                range: "stocks_coefs!A1",
                valueInputOption: "RAW",
                requestBody: { values },
            });

            logger.info(`Successfully updated spreadsheet ${spreadsheetId}`);
        } catch (error) {
            logger.error(`Error updating spreadsheet ${spreadsheetId}:`, error);
            throw error;
        }
    }

    async ensureStocksCoefsSheet(spreadsheetId: string): Promise<void> {
        if (!this.sheets) return;
        try {
            const response = await this.sheets.spreadsheets.get({
                spreadsheetId,
            });

            const sheets: sheets_v4.Schema$Sheet[] = response.data.sheets ?? [];
            const stocksCoefsSheet = sheets.find((sheet: sheets_v4.Schema$Sheet) => sheet.properties?.title === "stocks_coefs");

            if (!stocksCoefsSheet) {
                await this.sheets.spreadsheets.batchUpdate({
                    spreadsheetId,
                    requestBody: {
                        requests: [
                            {
                                addSheet: {
                                    properties: {
                                        title: "stocks_coefs",
                                    },
                                },
                            },
                        ],
                    },
                });

                logger.info(`Created stocks_coefs sheet in spreadsheet ${spreadsheetId}`);
            }
        } catch (error) {
            logger.error(`Error ensuring stocks_coefs sheet in ${spreadsheetId}:`, error);
            throw error;
        }
    }

    getSpreadsheetIds(): string[] {
        return [...this.spreadsheetIds];
    }

    private getPrimaryCoefficientValue(tariff: TariffRecord): number {
        const deliveryCoef = this.parseCoefficient(tariff.box_delivery_coef_expr);
        if (deliveryCoef !== null) {
            return deliveryCoef;
        }

        const storageCoef = this.parseCoefficient(tariff.box_storage_coef_expr);
        if (storageCoef !== null) {
            return storageCoef;
        }

        return Number.POSITIVE_INFINITY;
    }

    private parseCoefficient(value: string): number | null {
        return parseCoefficient(value);
    }
}
