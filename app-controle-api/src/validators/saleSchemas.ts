import { z } from "zod";

const money = z.number().max(9_999_999_999_999).multipleOf(0.01);
const optionalMoney = money.nonnegative().nullish();
const optionalText = (max: number) =>
  z.string().trim().max(max).transform((v) => v || null).nullish();

export const createSaleSchema = z.object({
  saleDate: z.iso.date(),
  description: z.string().trim().min(2).max(1000),
  serviceCode: optionalText(20),
  invoiceNumber: optionalText(20),
  accessKey: z
    .string()
    .transform((v) => v.replace(/\s/g, "").toUpperCase())
    .pipe(z.string().regex(/^[0-9A-Z]{50}$/, "Access key must have 50 characters"))
    .nullish(),
  amount: money.positive(),
  issAmount: optionalMoney,
  issuedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/, "Invalid date and time").nullish(),
  dpsNumber: optionalText(20),
  dpsSeries: optionalText(10),
  serviceName: optionalText(300),
  nbsCode: optionalText(20),
  serviceLocation: optionalText(150),
  issLocation: optionalText(150),
  issBase: optionalMoney,
  issRate: z.number().min(0).max(100).multipleOf(0.01).nullish(),
  issWithheld: z.boolean().nullish(),
  irrfAmount: optionalMoney,
  socialSecurityAmount: optionalMoney,
  socialContributionsAmount: optionalMoney,
  pisAmount: optionalMoney,
  cofinsAmount: optionalMoney,
  unconditionalDiscount: optionalMoney,
  conditionalDiscount: optionalMoney,
  totalWithheld: optionalMoney,
  ibsCbsAmount: optionalMoney,
  netAmount: money.nonnegative().optional(), // same as amount when not sent
  invoiceId: z.uuid().nullish(), // PDF already uploaded to the same client
});

export const updateSaleSchema = createSaleSchema.partial();

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type UpdateSaleInput = z.infer<typeof updateSaleSchema>;
