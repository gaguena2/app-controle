import type { Request, Response } from "express";
import { timesheetService } from "../services/timesheetService.js";
import { monthSchema, saveDaysSchema, timesheetParamsSchema } from "../validators/timesheetSchemas.js";

export const timesheetController = {
  async show(req: Request<{ month: string }>, res: Response) {
    res.json(await timesheetService.getMonth(monthSchema.parse(req.params.month)));
  },

  async saveDays(req: Request<{ month: string; employeeId: string }>, res: Response) {
    const { month, employeeId } = timesheetParamsSchema.parse(req.params);
    res.json(await timesheetService.saveDays(month, employeeId, saveDaysSchema.parse(req.body)));
  },
};
