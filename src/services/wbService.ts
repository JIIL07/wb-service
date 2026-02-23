import axios, { AxiosResponse } from "axios";
import { TariffRepository } from "#repositories/tariffRepository.js";
import { WBTariff, WBApiResponse, TariffRecord, wbApiResponseSchema } from "#types/wb.js";
import { getDateInTimezone } from "#utils/dateTimezone.js";
import env from "#config/env/env.js";
import log4js from "log4js";

const logger = log4js.getLogger("WBService");

export class WBService {
    private readonly tariffRepository: TariffRepository;

    private readonly apiUrl = "https://common-api.wildberries.ru/api/v1/tariffs/box";
    private readonly apiToken: string;
    private readonly wbTimezone: string;

    constructor(tariffRepository?: TariffRepository) {
        this.tariffRepository = tariffRepository ?? new TariffRepository();
        this.apiToken = env.WB_API_TOKEN || "";
        this.wbTimezone = env.WB_DATE_TIMEZONE || "Europe/Moscow";
    }

    async fetchTariffs(): Promise<WBTariff[]> {
        try {
            logger.info("Fetching tariffs from WB API...");

            if (!this.apiToken) {
                throw new Error("WB_API_TOKEN is required to fetch tariffs");
            }

            const today = getDateInTimezone(this.wbTimezone);
            const response: AxiosResponse<WBApiResponse> = await axios.get(this.apiUrl, {
                params: {
                    date: today,
                },
                headers: {
                    "Authorization": `Bearer ${this.apiToken}`,
                    "Content-Type": "application/json",
                },
                timeout: 30000,
            });

            if (response.status != 200) {
                throw new Error(`API Error: ${response.status} - ${response.statusText}`);
            }

            const parsed = wbApiResponseSchema.safeParse(response.data);
            if (!parsed.success) {
                throw new Error(`WB API response validation failed: ${parsed.error.message}`);
            }

            const warehouseList = parsed.data.response.data.warehouseList;
            const normalizedTariffs = warehouseList.map((tariff) => this.normalizeTariff(tariff));
            logger.info(`Successfully fetched ${normalizedTariffs.length} tariffs`);
            return normalizedTariffs;
        } catch (error) {
            logger.error("Error fetching tariffs from WB API:", error);
            throw error;
        }
    }

    async saveTariffs(tariffs: WBTariff[], date: string): Promise<void> {
        try {
            logger.info(`Saving ${tariffs.length} tariffs for date ${date}...`);

            const tariffRecords = tariffs.map((tariff) => ({
                warehouse_name: tariff.warehouseName,
                geo_name: tariff.geoName,
                box_delivery_base: tariff.boxDeliveryBase,
                box_delivery_coef_expr: tariff.boxDeliveryCoefExpr,
                box_delivery_liter: tariff.boxDeliveryLiter,
                box_delivery_marketplace_base: tariff.boxDeliveryMarketplaceBase,
                box_delivery_marketplace_coef_expr: tariff.boxDeliveryMarketplaceCoefExpr,
                box_delivery_marketplace_liter: tariff.boxDeliveryMarketplaceLiter,
                box_storage_base: tariff.boxStorageBase,
                box_storage_coef_expr: tariff.boxStorageCoefExpr,
                box_storage_liter: tariff.boxStorageLiter,
                date,
            }));

            await this.tariffRepository.upsertTariffs(tariffRecords);
            logger.info(`Successfully saved tariffs for date ${date}`);
        } catch (error) {
            logger.error("Error saving tariffs to database:", error);
            throw error;
        }
    }

    async getTariffsByDate(date: string): Promise<TariffRecord[]> {
        try {
            return this.tariffRepository.findByDate(date);
        } catch (error) {
            logger.error("Error fetching tariffs from database:", error);
            throw error;
        }
    }

    async getLatestTariffs(): Promise<TariffRecord[]> {
        try {
            return this.tariffRepository.getLatestTariffs();
        } catch (error) {
            logger.error("Error fetching latest tariffs:", error);
            throw error;
        }
    }

    async updateTariffs(): Promise<void> {
        try {
            const today = getDateInTimezone(this.wbTimezone);
            const tariffs = await this.fetchTariffs();
            await this.saveTariffs(tariffs, today);
        } catch (error) {
            logger.error("Error updating tariffs:", error);
            throw error;
        }
    }

    private normalizeTariff(tariff: WBTariff): WBTariff {
        return {
            boxDeliveryBase: this.normalizeNumericValue(tariff.boxDeliveryBase),
            boxDeliveryCoefExpr: this.normalizeNumericValue(tariff.boxDeliveryCoefExpr),
            boxDeliveryLiter: this.normalizeNumericValue(tariff.boxDeliveryLiter),
            boxDeliveryMarketplaceBase: this.normalizeNumericValue(tariff.boxDeliveryMarketplaceBase),
            boxDeliveryMarketplaceCoefExpr: this.normalizeNumericValue(tariff.boxDeliveryMarketplaceCoefExpr),
            boxDeliveryMarketplaceLiter: this.normalizeNumericValue(tariff.boxDeliveryMarketplaceLiter),
            boxStorageBase: this.normalizeNumericValue(tariff.boxStorageBase),
            boxStorageCoefExpr: this.normalizeNumericValue(tariff.boxStorageCoefExpr),
            boxStorageLiter: this.normalizeNumericValue(tariff.boxStorageLiter),
            geoName: this.normalizeTextValue(tariff.geoName),
            warehouseName: this.normalizeTextValue(tariff.warehouseName),
        };
    }

    private normalizeNumericValue(value: string): string {
        return value.trim().replace(",", ".");
    }

    private normalizeTextValue(value: string): string {
        return value.trim();
    }
}
