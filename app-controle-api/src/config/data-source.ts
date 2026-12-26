import "reflect-metadata";
import { DataSource, type DataSourceOptions } from "typeorm";
import { env } from "./env.js";
import { Address } from "../entities/Address.js";
import { Client } from "../entities/Client.js";

const defaultPorts: Record<typeof env.DB_TYPE, number> = {
  mysql: 3306,
  mariadb: 3306,
  postgres: 5432,
  oracle: 1521,
  mssql: 1433,
};

const common = {
  host: env.DB_HOST,
  port: env.DB_PORT ?? defaultPorts[env.DB_TYPE],
  username: env.DB_USER,
  password: env.DB_PASSWORD,
  entities: [Client, Address],
  synchronize: env.DB_SYNCHRONIZE,
  logging: env.DB_LOGGING,
};

// Each driver needs its own npm package: mysql2 | pg | oracledb | mssql
function buildOptions(): DataSourceOptions {
  switch (env.DB_TYPE) {
    case "oracle":
      return { ...common, type: "oracle", serviceName: env.DB_SERVICE_NAME || env.DB_NAME };
    case "mssql":
      return { ...common, type: "mssql", database: env.DB_NAME, options: { trustServerCertificate: true } };
    default:
      return { ...common, type: env.DB_TYPE, database: env.DB_NAME };
  }
}

export const AppDataSource = new DataSource(buildOptions());
