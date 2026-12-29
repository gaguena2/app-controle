import { Between } from "typeorm";
import { AppDataSource } from "../config/data-source.js";
import { WorkDay } from "../entities/WorkDay.js";
import { AppError } from "../errors/AppError.js";
import { employeeRepository } from "../repositories/employeeRepository.js";
import { workDayRepository } from "../repositories/workDayRepository.js";
import { payInCents, rateOn } from "../utils/pay.js";
import type { SaveDaysInput } from "../validators/timesheetSchemas.js";
import { employeeService } from "./employeeService.js";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function lastDateOf(month: string) {
  return new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).toISOString().slice(0, 10);
}

export const timesheetService = {
  /**
   * Hours of a month (YYYY-MM) and what to pay for them. Every total is the sum
   * of the daily amounts, so days, fortnights and month always match.
   */
  async getMonth(month: string) {
    const firstDate = `${month}-01`;
    const lastDate = lastDateOf(month);
    const [employees, workDays] = await Promise.all([
      employeeRepository.find({ relations: { rates: true }, order: { name: "ASC", id: "ASC" } }),
      workDayRepository.find({
        where: { workDate: Between(firstDate, lastDate) },
        relations: { employee: true },
        order: { workDate: "ASC" },
      }),
    ]);

    const rows = employees
      .map((employee) => {
        const days = workDays
          .filter((day) => day.employee.id === employee.id)
          .map(({ workDate, minutes }) => {
            const hourlyRate = rateOn(employee.rates, workDate);
            return { date: workDate, minutes, hourlyRate, cents: payInCents(minutes, hourlyRate ?? 0) };
          });
        const rates = [
          { startDate: firstDate, hourlyRate: rateOn(employee.rates, firstDate) },
          ...employee.rates
            .filter((r) => r.startDate > firstDate && r.startDate <= lastDate)
            .sort((a, b) => a.startDate.localeCompare(b.startDate))
            .map(({ startDate, hourlyRate }) => ({ startDate, hourlyRate })),
        ].filter((r) => r.hourlyRate !== null);
        const firstHalf = sum(days.filter((d) => Number(d.date.slice(8)) <= 15).map((d) => d.cents));
        const total = sum(days.map((d) => d.cents));
        return { employee, rates, days, firstHalf, secondHalf: total - firstHalf, total };
      })
      // Someone who left still shows up in the months they worked
      .filter(({ employee, days }) => employee.active || days.length > 0);

    return {
      month,
      employees: rows.map(({ employee, rates, days, firstHalf, secondHalf, total }) => ({
        id: employee.id,
        name: employee.name,
        active: employee.active,
        dailyMinutes: employee.dailyMinutes,
        rates, // in force during the month, oldest first. More than one when it changed midway
        // hourlyRate is null on days before the first rate
        days: days.map(({ date, minutes, hourlyRate, cents }) => ({ date, minutes, hourlyRate, amount: cents / 100 })),
        totalMinutes: sum(days.map((d) => d.minutes)),
        firstHalfAmount: firstHalf / 100,
        secondHalfAmount: secondHalf / 100,
        totalAmount: total / 100,
      })),
      totalMinutes: sum(rows.flatMap((r) => r.days.map((d) => d.minutes))),
      firstHalfAmount: sum(rows.map((r) => r.firstHalf)) / 100,
      secondHalfAmount: sum(rows.map((r) => r.secondHalf)) / 100,
      totalAmount: sum(rows.map((r) => r.total)) / 100,
    };
  },

  /** Replaces the days of one employee in a month and returns the updated month. */
  async saveDays(month: string, employeeId: string, { days }: SaveDaysInput) {
    if (days.some((day) => !day.date.startsWith(`${month}-`))) throw new AppError("Every day must be in the month");
    const { id } = await employeeService.findById(employeeId);
    const employee = { id };
    await AppDataSource.transaction(async (manager) => {
      await manager.delete(WorkDay, { employee, workDate: Between(`${month}-01`, lastDateOf(month)) });
      if (days.length) {
        await manager.insert(WorkDay, days.map(({ date, minutes }) => ({ employee, workDate: date, minutes })));
      }
    });
    return this.getMonth(month);
  },
};
