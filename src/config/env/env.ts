import dotenv from "dotenv";
import { z } from "zod";
dotenv.config();

const envSchema = z.object({
    NODE_ENV: z.union([z.undefined(), z.enum(["development", "production"])]),
    POSTGRES_HOST: z.union([z.undefined(), z.string()]),
    POSTGRES_PORT: z
        .string()
        .regex(/^[0-9]+$/)
        .transform((value) => parseInt(value)),
    POSTGRES_DB: z.string(),
    POSTGRES_USER: z.string(),
    POSTGRES_PASSWORD: z.string(),
    APP_PORT: z.union([
        z.undefined(),
        z
            .string()
            .regex(/^[0-9]+$/)
            .transform((value) => parseInt(value)),
    ]),
    WB_API_TOKEN: z.union([z.undefined(), z.string()]),
    WB_DATE_TIMEZONE: z.union([z.undefined(), z.string()]),

    GOOGLE_SHEETS_CREDENTIALS_PATH: z.union([z.undefined(), z.string()]),
    GOOGLE_SHEETS_SPREADSHEET_IDS: z.union([z.undefined(), z.string()]),
    SCHEDULER_ENABLED: z.union([z.undefined(), z.string().transform((val) => val === "true")]),
    TARIFFS_UPDATE_INTERVAL: z.union([z.undefined(), z.string()]),
    GOOGLE_SHEETS_UPDATE_INTERVAL: z.union([z.undefined(), z.string()]),
});

const env = envSchema.parse({
    POSTGRES_HOST: process.env.POSTGRES_HOST,
    POSTGRES_PORT: process.env.POSTGRES_PORT,
    POSTGRES_DB: process.env.POSTGRES_DB,
    POSTGRES_USER: process.env.POSTGRES_USER,
    POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD,
    NODE_ENV: process.env.NODE_ENV,
    APP_PORT: process.env.APP_PORT,
    WB_API_TOKEN: process.env.WB_API_TOKEN,
    WB_DATE_TIMEZONE: process.env.WB_DATE_TIMEZONE,

    GOOGLE_SHEETS_CREDENTIALS_PATH: process.env.GOOGLE_SHEETS_CREDENTIALS_PATH,
    GOOGLE_SHEETS_SPREADSHEET_IDS: process.env.GOOGLE_SHEETS_SPREADSHEET_IDS,
    SCHEDULER_ENABLED: process.env.SCHEDULER_ENABLED,
    TARIFFS_UPDATE_INTERVAL: process.env.TARIFFS_UPDATE_INTERVAL,
    GOOGLE_SHEETS_UPDATE_INTERVAL: process.env.GOOGLE_SHEETS_UPDATE_INTERVAL,
});

export default env;
