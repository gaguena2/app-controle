import { z } from "zod";
import { cleanDocument, isValidDocument, personTypeOf } from "../utils/document.js";

const STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

const addressSchema = z.object({
  id: z.uuid().optional(), // present when keeping/editing an existing address
  street: z.string().trim().min(1).max(150),
  number: z.string().trim().min(1).max(20),
  complement: z.string().trim().max(100).nullish(),
  district: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().toUpperCase().pipe(z.enum(STATES)),
  zipCode: z.string().transform((v) => v.replace(/[\s.-]/g, "")).pipe(z.string().regex(/^\d{8}$/, "Invalid zip code")),
  cityIbgeCode: z.string().trim().regex(/^\d{7}$/, "Invalid IBGE code").nullish(),
  isPrimary: z.boolean().default(false),
});

const addressesSchema = z
  .array(addressSchema)
  .max(20)
  .refine((list) => list.filter((a) => a.isPrimary).length <= 1, "Only one address can be primary")
  // Without an explicit choice, the first address is the primary one
  .transform((list) =>
    list.some((a) => a.isPrimary) ? list : list.map((a, i) => ({ ...a, isPrimary: i === 0 })),
  );

const clientSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.email().max(150).transform((v) => v.toLowerCase()).nullish(),
  phone: z.string().trim().max(20).nullish(),
  personType: z.enum(["PF", "PJ"]).optional(),
  document: z
    .string()
    .transform(cleanDocument)
    .refine(isValidDocument, "Invalid CPF/CNPJ")
    .nullish(),
  municipalRegistration: z.string().trim().max(30).nullish(),
  active: z.boolean().optional(),
  addresses: addressesSchema.optional(),
});

function documentMatchesType(data: { personType?: string; document?: string | null }) {
  return !data.personType || !data.document || personTypeOf(data.document) === data.personType;
}
const mismatch = { path: ["document"], message: "Document does not match person type" };

export const createClientSchema = clientSchema.refine(documentMatchesType, mismatch);

export const updateClientSchema = clientSchema.partial().refine(documentMatchesType, mismatch);

export const listClientsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type ListClientsQuery = z.infer<typeof listClientsQuerySchema>;
