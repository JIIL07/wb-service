import type { Knex } from "knex";
import knex from "#postgres/knex.js";
import type { TariffRecord } from "#types/wb.js";

export type TariffInsertRecord = Omit<TariffRecord, "id" | "created_at" | "updated_at">;

const CHUNK_SIZE = 100;

export class TariffRepository {
    async upsertTariffs(records: TariffInsertRecord[]): Promise<void> {
        await knex.transaction(async (trx: Knex.Transaction) => {
            const chunks = this.chunkArray(records, CHUNK_SIZE);
            for (const chunk of chunks) {
                await trx("tariffs")
                    .insert(chunk)
                    .onConflict(["warehouse_name", "date"])
                    .merge({
                        geo_name: trx.raw("EXCLUDED.geo_name"),
                        box_delivery_base: trx.raw("EXCLUDED.box_delivery_base"),
                        box_delivery_coef_expr: trx.raw("EXCLUDED.box_delivery_coef_expr"),
                        box_delivery_liter: trx.raw("EXCLUDED.box_delivery_liter"),
                        box_delivery_marketplace_base: trx.raw("EXCLUDED.box_delivery_marketplace_base"),
                        box_delivery_marketplace_coef_expr: trx.raw("EXCLUDED.box_delivery_marketplace_coef_expr"),
                        box_delivery_marketplace_liter: trx.raw("EXCLUDED.box_delivery_marketplace_liter"),
                        box_storage_base: trx.raw("EXCLUDED.box_storage_base"),
                        box_storage_coef_expr: trx.raw("EXCLUDED.box_storage_coef_expr"),
                        box_storage_liter: trx.raw("EXCLUDED.box_storage_liter"),
                        updated_at: trx.fn.now(),
                    });
            }
        });
    }

    async findByDate(date: string): Promise<TariffRecord[]> {
        return knex("tariffs").where("date", date).orderBy("warehouse_name", "asc");
    }

    async findLatestDate(): Promise<string | null> {
        const row = await knex("tariffs").max("date as latest_date").first();
        return row?.latest_date ?? null;
    }

    async getLatestTariffs(): Promise<TariffRecord[]> {
        const latestDate = await this.findLatestDate();
        if (!latestDate) {
            return [];
        }
        return this.findByDate(latestDate);
    }

    private chunkArray<T>(array: T[], size: number): T[][] {
        const chunks: T[][] = [];
        for (let i = 0; i < array.length; i += size) {
            chunks.push(array.slice(i, i + size));
        }
        return chunks;
    }
}
