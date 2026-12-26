import type { Request, Response } from "express";
import { importInvoice } from "../services/importService.js";
import { invoiceService } from "../services/invoiceService.js";
import { uploadInvoiceQuerySchema } from "../validators/invoiceSchemas.js";

type ClientParams = { clientId: string };
type InvoiceParams = ClientParams & { id: string };

export const invoiceController = {
  async list(req: Request<ClientParams>, res: Response) {
    res.json(await invoiceService.list(req.params.clientId));
  },

  async create(req: Request<ClientParams>, res: Response) {
    const { fileName } = uploadInvoiceQuerySchema.parse(req.query);
    res.status(201).json(await invoiceService.create(req.params.clientId, fileName, req.body));
  },

  async import(req: Request, res: Response) {
    const { fileName } = uploadInvoiceQuerySchema.parse(req.query);
    const result = await importInvoice(fileName, req.body);
    res.status(result.status === "created" ? 201 : 200).json(result);
  },

  async file(req: Request<InvoiceParams>, res: Response) {
    const file = await invoiceService.filePath(req.params.clientId, req.params.id);
    res.set({ "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" });
    res.sendFile(file, { dotfiles: "allow", cacheControl: false });
  },

  async data(req: Request<InvoiceParams>, res: Response) {
    res.json(await invoiceService.readData(req.params.clientId, req.params.id));
  },

  async remove(req: Request<InvoiceParams>, res: Response) {
    await invoiceService.remove(req.params.clientId, req.params.id);
    res.status(204).send();
  },
};
