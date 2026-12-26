import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().default(3333),
  DB_TYPE: z.enum(["mysql", "mariadb", "postgres", "oracle", "mssql"]).default("mysql"),
  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().optional(),
  DB_USER: z.string(),
  DB_PASSWORD: z.string(),
  DB_NAME: z.string(),
  DB_SERVICE_NAME: z.string().optional(),
  DB_SYNCHRONIZE: z.stringbool().default(false),
  DB_LOGGING: z.stringbool().default(false),
});

export const env = envSchema.parse(process.env);
