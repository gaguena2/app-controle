import { AppDataSource } from "../config/data-source.js";
import { Bill } from "../entities/Bill.js";

export const billRepository = AppDataSource.getRepository(Bill);
