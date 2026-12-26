import type { Request, Response } from "express";
import { userService } from "../services/userService.js";
import { listClientsQuerySchema } from "../validators/clientSchemas.js";
import { createUserSchema, updateUserSchema } from "../validators/userSchemas.js";

type IdParams = { id: string };

export const userController = {
  async list(req: Request, res: Response) {
    res.json(await userService.list(listClientsQuerySchema.parse(req.query)));
  },

  async show(req: Request<IdParams>, res: Response) {
    res.json(await userService.findById(req.params.id));
  },

  async create(req: Request, res: Response) {
    res.status(201).json(await userService.create(createUserSchema.parse(req.body)));
  },

  async update(req: Request<IdParams>, res: Response) {
    const input = updateUserSchema.parse(req.body);
    res.json(await userService.update(req.params.id, input, req.user.id));
  },

  async remove(req: Request<IdParams>, res: Response) {
    await userService.remove(req.params.id, req.user.id);
    res.status(204).send();
  },
};
