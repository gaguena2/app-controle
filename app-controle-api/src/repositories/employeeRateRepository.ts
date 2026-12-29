import { AppDataSource } from "../config/data-source.js";
import { EmployeeRate } from "../entities/EmployeeRate.js";

export const employeeRateRepository = AppDataSource.getRepository(EmployeeRate);
