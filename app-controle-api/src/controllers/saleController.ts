import type { Request, Response } from "express";
import { saleService } from "../services/saleService.js";
import { createSaleSchema, updateSaleSchema } from "../validators/saleSchemas.js";

type ClientParams = { clientId: string };
type SaleParams = ClientParams & { id: string };

export const saleController = {
  async list(req: Request<ClientParams>, res: Response) {
    res.json(await saleService.list(req.params.clientId));
  },

  async create(req: Request<ClientParams>, res: Response) {
    const input = createSaleSchema.parse(req.body);
    res.status(201).json(await saleService.create(req.params.clientId, input));
  },

  async update(req: Request<SaleParams>, res: Response) {
    const input = updateSaleSchema.parse(req.body);
    res.json(await saleService.update(req.params.clientId, req.params.id, input));
  },

  async remove(req: Request<SaleParams>, res: Response) {
    await saleService.remove(req.params.clientId, req.params.id);
    res.status(204).send();
  },
};
