import { AppDataSource } from "../config/data-source.js";
import { WorkDay } from "../entities/WorkDay.js";

export const workDayRepository = AppDataSource.getRepository(WorkDay);
