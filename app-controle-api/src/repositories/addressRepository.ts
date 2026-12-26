import { AppDataSource } from "../config/data-source.js";
import { Address } from "../entities/Address.js";

export const addressRepository = AppDataSource.getRepository(Address);
