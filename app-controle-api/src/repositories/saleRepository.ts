import { AppDataSource } from "../config/data-source.js";
import { Sale } from "../entities/Sale.js";

export const saleRepository = AppDataSource.getRepository(Sale);
