import { z } from "zod";

export const createClientSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.email().max(150).transform((v) => v.toLowerCase()),
  phone: z.string().trim().max(20).nullish(),
  document: z.string().trim().max(20).nullish(),
  active: z.boolean().optional(),
});

export const updateClientSchema = createClientSchema.partial();

export const listClientsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type ListClientsQuery = z.infer<typeof listClientsQuerySchema>;
