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
  UPLOADS_DIR: z.string().min(1).default("uploads"), // relative to where the API is started
  // No default on purpose: whoever knows the secret can forge tokens
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_HOURS: z.coerce.number().positive().default(8),
});

export const env = envSchema.parse(process.env);
