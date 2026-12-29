import { Router } from "express";
import { timesheetController } from "../controllers/timesheetController.js";

export const timesheetRoutes = Router();

timesheetRoutes.get("/:month", timesheetController.show);
timesheetRoutes.put("/:month/employees/:employeeId", timesheetController.saveDays);
