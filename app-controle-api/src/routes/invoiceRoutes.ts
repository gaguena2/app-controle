import express, { Router } from "express";
import { invoiceController } from "../controllers/invoiceController.js";

// The body is the PDF itself, one file per request
const pdfBody = express.raw({ type: "application/pdf", limit: "10mb" });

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
