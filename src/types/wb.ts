import { z } from "zod";

export interface WBTariff {
    boxDeliveryBase: string;
    boxDeliveryCoefExpr: string;
    boxDeliveryLiter: string;
    boxDeliveryMarketplaceBase: string;
    boxDeliveryMarketplaceCoefExpr: string;
    boxDeliveryMarketplaceLiter: string;
    boxStorageBase: string;
    boxStorageCoefExpr: string;
    boxStorageLiter: string;
    geoName: string;
    warehouseName: string;
}

export interface WBApiResponse {
    response: {
        data: {
            dtNextBox: string;
            dtTillMax: string;
            warehouseList: WBTariff[];
        };
    };
}

export interface TariffRecord {
    id?: number;
    warehouse_name: string;
    geo_name: string;
    box_delivery_base: string;
    box_delivery_coef_expr: string;
    box_delivery_liter: string;
    box_delivery_marketplace_base: string;
    box_delivery_marketplace_coef_expr: string;
    box_delivery_marketplace_liter: string;
    box_storage_base: string;
    box_storage_coef_expr: string;
    box_storage_liter: string;
    date: string;
    created_at?: Date;
    updated_at?: Date;
}

const wbStringField = z.union([z.string(), z.number(), z.null(), z.undefined()]).transform((value) => {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value).trim();
});

export const wbTariffSchema = z.object({
    boxDeliveryBase: wbStringField,
    boxDeliveryCoefExpr: wbStringField,
    boxDeliveryLiter: wbStringField,
    boxDeliveryMarketplaceBase: wbStringField,
    boxDeliveryMarketplaceCoefExpr: wbStringField,
    boxDeliveryMarketplaceLiter: wbStringField,
    boxStorageBase: wbStringField,
    boxStorageCoefExpr: wbStringField,
    boxStorageLiter: wbStringField,
    geoName: wbStringField,
    warehouseName: wbStringField,
});

export const wbApiResponseSchema = z.object({
    response: z.object({
        data: z.object({
            dtNextBox: wbStringField,
            dtTillMax: wbStringField,
            warehouseList: z.array(wbTariffSchema),
        }),
    }),
});
