import { z } from "zod";

const rateSchema = z.object({
  id: z.uuid().optional(), // on update, send it to keep or edit an existing rate
  startDate: z.iso.date().refine((date) => date >= "2000-01-01" && date <= "2099-12-31", "Year must be from 2000 to 2099"),
  hourlyRate: z.number().positive().max(99_999).multipleOf(0.01),
});

export const createEmployeeSchema = z.object({
  name: z.string().trim().min(2).max(150),
  active: z.boolean().optional(),
  dailyMinutes: z.int().min(0).max(24 * 60).optional(),
  rates: z
    .array(rateSchema)
    .min(1)
    .max(200)
    .refine((rates) => new Set(rates.map((r) => r.startDate)).size === rates.length, "Only one rate per start date"),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export type RateInput = z.infer<typeof rateSchema>;
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
