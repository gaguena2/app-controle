import "reflect-metadata";
import { DataSource, type DataSourceOptions } from "typeorm";
import { env } from "./env.js";
import { Address } from "../entities/Address.js";
import { Bill } from "../entities/Bill.js";
import { Client } from "../entities/Client.js";
import { Employee } from "../entities/Employee.js";
import { EmployeeRate } from "../entities/EmployeeRate.js";
import { Invoice } from "../entities/Invoice.js";
import { Sale } from "../entities/Sale.js";
import { User } from "../entities/User.js";
import { WorkDay } from "../entities/WorkDay.js";
import { CreateUsers1798286400000 } from "../migrations/1798286400000-CreateUsers.js";
import { CreateEmployees1798459200000 } from "../migrations/1798459200000-CreateEmployees.js";
import { AddDailyMinutes1798545600000 } from "../migrations/1798545600000-AddDailyMinutes.js";
import { CreateBills1798632000000 } from "../migrations/1798632000000-CreateBills.js";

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
  entities: [Client, Address, Invoice, Sale, User, Employee, EmployeeRate, WorkDay, Bill],
  // Imported classes work both with tsx (src) and compiled (dist). They run on startup, before synchronize
  migrations: [CreateUsers1798286400000, CreateEmployees1798459200000, AddDailyMinutes1798545600000, CreateBills1798632000000],
  migrationsRun: true,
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
