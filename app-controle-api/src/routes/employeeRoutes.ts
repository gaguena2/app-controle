import { Router } from "express";
import { employeeController } from "../controllers/employeeController.js";

export const employeeRoutes = Router();

employeeRoutes.get("/", employeeController.list);
employeeRoutes.get("/:id", employeeController.show);
employeeRoutes.post("/", employeeController.create);
employeeRoutes.put("/:id", employeeController.update);
employeeRoutes.delete("/:id", employeeController.remove);
