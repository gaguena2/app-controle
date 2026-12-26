import { Router } from "express";
import { clientController } from "../controllers/clientController.js";

export const clientRoutes = Router();

clientRoutes.get("/", clientController.list);
clientRoutes.get("/:id", clientController.show);
clientRoutes.post("/", clientController.create);
clientRoutes.put("/:id", clientController.update);
clientRoutes.delete("/:id", clientController.remove);
