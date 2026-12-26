import { Router } from "express";
import { saleController } from "../controllers/saleController.js";

// mergeParams: clientId comes from the parent route
export const saleRoutes = Router({ mergeParams: true });

saleRoutes.get("/", saleController.list);
saleRoutes.post("/", saleController.create);
saleRoutes.put("/:id", saleController.update);
saleRoutes.delete("/:id", saleController.remove);
