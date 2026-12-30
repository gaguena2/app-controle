import { Router } from "express";
import { invoiceController } from "../controllers/invoiceController.js";
import { pdfBody } from "../middlewares/pdfBody.js";

// Finds or creates the client from the invoice, and creates the sale
export const importRoutes = Router();
importRoutes.post("/import", pdfBody, invoiceController.import);

// mergeParams: clientId comes from the parent route
export const invoiceRoutes = Router({ mergeParams: true });

invoiceRoutes.get("/", invoiceController.list);
invoiceRoutes.post("/", pdfBody, invoiceController.create);
invoiceRoutes.get("/:id/file", invoiceController.file);
invoiceRoutes.get("/:id/data", invoiceController.data);
invoiceRoutes.delete("/:id", invoiceController.remove);
