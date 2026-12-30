import { Router } from "express";
import { healthController } from "../controllers/healthController.js";
import { authenticate, requirePasswordChanged } from "../middlewares/auth.js";
import { authRoutes } from "./authRoutes.js";
import { billRoutes } from "./billRoutes.js";
import { clientRoutes } from "./clientRoutes.js";
import { employeeRoutes } from "./employeeRoutes.js";
import { importRoutes, invoiceRoutes } from "./invoiceRoutes.js";
import { saleRoutes } from "./saleRoutes.js";
import { timesheetRoutes } from "./timesheetRoutes.js";
import { userRoutes } from "./userRoutes.js";

export const routes = Router();

// Public
routes.get("/health", healthController);
routes.use("/auth", authRoutes);

// Everything registered below requires a token
routes.use(authenticate, requirePasswordChanged);
routes.use("/clients/:clientId/invoices", invoiceRoutes);
routes.use("/clients/:clientId/sales", saleRoutes);
routes.use("/clients", clientRoutes);
routes.use("/invoices", importRoutes);
routes.use("/bills", billRoutes);
routes.use("/employees", employeeRoutes);
routes.use("/timesheets", timesheetRoutes);
routes.use("/users", userRoutes);
