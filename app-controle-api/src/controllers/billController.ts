import type { Request, Response } from "express";
import { billService } from "../services/billService.js";
import { createBillSchema, listBillsQuerySchema, updateBillSchema } from "../validators/billSchemas.js";
import { uploadInvoiceQuerySchema } from "../validators/invoiceSchemas.js";

type IdParams = { id: string };

export const billController = {
  async list(req: Request, res: Response) {
    res.json(await billService.list(listBillsQuerySchema.parse(req.query)));
  },

  async summary(_req: Request, res: Response) {
    res.json(await billService.summary());
  },

  async show(req: Request<IdParams>, res: Response) {
    res.json(await billService.findById(req.params.id));
  },

  async create(req: Request, res: Response) {
    res.status(201).json(await billService.create(createBillSchema.parse(req.body)));
  },

  async import(req: Request, res: Response) {
    const { fileName } = uploadInvoiceQuerySchema.parse(req.query);
    const result = await billService.import(fileName, req.body);
    res.status(result.status === "created" ? 201 : 200).json(result);
  },

  async update(req: Request<IdParams>, res: Response) {
    res.json(await billService.update(req.params.id, updateBillSchema.parse(req.body)));
  },

  async remove(req: Request<IdParams>, res: Response) {
    await billService.remove(req.params.id);
    res.status(204).send();
  },

  async saveFile(req: Request<IdParams>, res: Response) {
    const { fileName } = uploadInvoiceQuerySchema.parse(req.query);
    res.json(await billService.saveFile(req.params.id, fileName, req.body));
  },

  async file(req: Request<IdParams>, res: Response) {
    const file = await billService.filePath(req.params.id);
    res.set({ "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" });
    res.sendFile(file, { dotfiles: "allow", cacheControl: false });
  },
};
