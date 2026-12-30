import { z } from "zod";
import { isValidDigitableLine } from "../utils/digitableLine.js";
import { cleanDocument, isValidDocument } from "../utils/document.js";

const money = z.number().positive().max(9_999_999_999_999).multipleOf(0.01);
const date = z.iso.date().refine((d) => d >= "2000-01-01" && d <= "2099-12-31", "Year must be from 2000 to 2099");
const optionalText = (max: number) =>
  z.string().trim().max(max).transform((v) => v || null).nullish();

export const createBillSchema = z.object({
  supplierName: z.string().trim().min(2).max(150),
  supplierDocument: z
    .string()
    .transform((v) => cleanDocument(v) || null)
    .refine((v) => v === null || isValidDocument(v), "Invalid CPF or CNPJ")
    .nullish(),
  description: optionalText(300),
  documentNumber: optionalText(50),
  digitableLine: z
    .string()
    .transform((v) => v.replace(/[\s.-]/g, "") || null)
    .refine((v) => v === null || isValidDigitableLine(v), "Invalid digitable line")
    .nullish(),
  dueDate: date,
  amount: money,
  paidDate: date.nullish(), // null reopens the bill
  paidAmount: money.nullish(), // same as amount when not sent
});

export const updateBillSchema = createBillSchema.partial();

export const listBillsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  status: z.enum(["open", "overdue", "paid", "all"]).default("all"), // open includes overdue
});

export type CreateBillInput = z.infer<typeof createBillSchema>;
export type UpdateBillInput = z.infer<typeof updateBillSchema>;
export type ListBillsQuery = z.infer<typeof listBillsQuerySchema>;
