import { And, LessThan, Like, MoreThanOrEqual, type EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source.js";
import { Employee } from "../entities/Employee.js";
import { EmployeeRate } from "../entities/EmployeeRate.js";
import { WorkDay } from "../entities/WorkDay.js";
import { ConflictError, NotFoundError } from "../errors/AppError.js";
import { employeeRepository } from "../repositories/employeeRepository.js";
import { workDayRepository } from "../repositories/workDayRepository.js";
import type { ListClientsQuery } from "../validators/clientSchemas.js";
import type { CreateEmployeeInput, RateInput, UpdateEmployeeInput } from "../validators/employeeSchemas.js";

/**
 * The list replaces the current one. Existing rates (sent with id) can be
 * corrected, but one that has already paid for hours cannot be removed.
 */
async function replaceRates(manager: EntityManager, employeeId: string, rates: RateInput[]) {
  const employee = { id: employeeId };
  const current = await manager.find(EmployeeRate, { where: { employee }, order: { startDate: "ASC" } });

  for (const [i, rate] of current.entries()) {
    if (rates.some((r) => r.id === rate.id)) continue;
    const next = current[i + 1];
    const start = MoreThanOrEqual(rate.startDate);
    const used = await manager.existsBy(WorkDay, {
      employee,
      workDate: next ? And(start, LessThan(next.startDate)) : start,
    });
    if (used) throw new ConflictError(`The rate from ${rate.startDate} has hours registered`, "RATE_IN_USE");
  }

  // Inserted again, as updating one by one could repeat a date halfway through
  await manager.delete(EmployeeRate, { employee });
  await manager.insert(
    EmployeeRate,
    rates.map(({ id, startDate, hourlyRate }) => ({
      ...(current.some((r) => r.id === id) && { id }),
      employee,
      startDate,
      hourlyRate,
    })),
  );
}

export const employeeService = {
  async list({ page, limit, search }: ListClientsQuery) {
    const [data, total] = await employeeRepository.findAndCount({
      where: search ? { name: Like(`%${search}%`) } : undefined,
      relations: { rates: true },
      order: { name: "ASC", id: "ASC", rates: { startDate: "DESC" } },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async findById(id: string) {
    const employee = await employeeRepository.findOne({
      where: { id },
      relations: { rates: true },
      order: { rates: { startDate: "DESC" } },
    });
    if (!employee) throw new NotFoundError("Employee not found");
    return employee;
  },

  async create({ rates, ...data }: CreateEmployeeInput) {
    const id = await AppDataSource.transaction(async (manager) => {
      const employee = await manager.save(Employee, manager.create(Employee, data));
      await replaceRates(manager, employee.id, rates);
      return employee.id;
    });
    return this.findById(id);
  },

  async update(id: string, { rates, ...data }: UpdateEmployeeInput) {
    await this.findById(id);
    await AppDataSource.transaction(async (manager) => {
      await manager.save(Employee, { id, ...data });
      if (rates) await replaceRates(manager, id, rates);
    });
    return this.findById(id);
  },

  async remove(id: string) {
    const employee = await this.findById(id);
    if (await workDayRepository.existsBy({ employee: { id } })) {
      throw new ConflictError("Employee has hours registered", "EMPLOYEE_HAS_HOURS");
    }
    await employeeRepository.delete(employee.id);
  },
};
