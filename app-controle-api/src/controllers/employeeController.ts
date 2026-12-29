import type { Request, Response } from "express";
import { employeeService } from "../services/employeeService.js";
import { listClientsQuerySchema } from "../validators/clientSchemas.js";
import { createEmployeeSchema, updateEmployeeSchema } from "../validators/employeeSchemas.js";

type IdParams = { id: string };

export const employeeController = {
  async list(req: Request, res: Response) {
    res.json(await employeeService.list(listClientsQuerySchema.parse(req.query)));
  },

  async show(req: Request<IdParams>, res: Response) {
    res.json(await employeeService.findById(req.params.id));
  },

  async create(req: Request, res: Response) {
    res.status(201).json(await employeeService.create(createEmployeeSchema.parse(req.body)));
  },

  async update(req: Request<IdParams>, res: Response) {
    res.json(await employeeService.update(req.params.id, updateEmployeeSchema.parse(req.body)));
  },

  async remove(req: Request<IdParams>, res: Response) {
    await employeeService.remove(req.params.id);
    res.status(204).send();
  },
};
