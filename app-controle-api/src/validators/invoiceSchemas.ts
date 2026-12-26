import { z } from "zod";

export const uploadInvoiceQuerySchema = z.object({
  fileName: z.string().trim().min(1).max(200),
});
