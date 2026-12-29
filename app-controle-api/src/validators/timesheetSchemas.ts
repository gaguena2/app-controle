import { z } from "zod";

export const monthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");

export const timesheetParamsSchema = z.object({ month: monthSchema, employeeId: z.uuid() });

export const saveDaysSchema = z.object({
  days: z
    .array(z.object({ date: z.iso.date(), minutes: z.int().min(0).max(24 * 60) })) // 0 is an absence
    .max(31)
    .refine((days) => new Set(days.map((d) => d.date)).size === days.length, "Only one entry per day"),
});

export type SaveDaysInput = z.infer<typeof saveDaysSchema>;
