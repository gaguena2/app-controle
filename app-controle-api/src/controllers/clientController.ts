import type { Request, Response } from "express";
import { clientService } from "../services/clientService.js";
import {
  createClientSchema,
  listClientsQuerySchema,
  updateClientSchema,
} from "../validators/clientSchemas.js";

type IdParams = { id: string };

export const clientController = {
  async list(req: Request, res: Response) {
    const query = listClientsQuerySchema.parse(req.query);
    res.json(await clientService.list(query));
  },

  async show(req: Request<IdParams>, res: Response) {
    res.json(await clientService.findById(req.params.id));
  },

  async create(req: Request, res: Response) {
    const input = createClientSchema.parse(req.body);
    res.status(201).json(await clientService.create(input));
  },

  async update(req: Request<IdParams>, res: Response) {
    const input = updateClientSchema.parse(req.body);
    res.json(await clientService.update(req.params.id, input));
  },

  async remove(req: Request<IdParams>, res: Response) {
    await clientService.remove(req.params.id);
    res.status(204).send();
  },
};
