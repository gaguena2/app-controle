import { AppDataSource } from "../config/data-source.js";
import { Employee } from "../entities/Employee.js";

export const employeeRepository = AppDataSource.getRepository(Employee);
