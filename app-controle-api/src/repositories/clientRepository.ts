import { AppDataSource } from "../config/data-source.js";
import { Client } from "../entities/Client.js";

export const clientRepository = AppDataSource.getRepository(Client);
