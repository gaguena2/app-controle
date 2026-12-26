import { Router } from "express";
import { healthController } from "../controllers/healthController.js";
import { clientRoutes } from "./clientRoutes.js";

export const routes = Router();

routes.get("/health", healthController);
routes.use("/clients", clientRoutes);
