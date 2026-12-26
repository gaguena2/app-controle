import { AppDataSource } from "../config/data-source.js";
import { Invoice } from "../entities/Invoice.js";

export const invoiceRepository = AppDataSource.getRepository(Invoice);
