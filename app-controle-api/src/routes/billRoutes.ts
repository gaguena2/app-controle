import { Router } from "express";
import { billController } from "../controllers/billController.js";
import { pdfBody } from "../middlewares/pdfBody.js";

export const billRoutes = Router();

billRoutes.get("/", billController.list);
billRoutes.get("/summary", billController.summary);
billRoutes.post("/", billController.create);
billRoutes.post("/import", pdfBody, billController.import);
billRoutes.get("/:id", billController.show);
billRoutes.put("/:id", billController.update);
billRoutes.delete("/:id", billController.remove);
billRoutes.get("/:id/file", billController.file);
billRoutes.put("/:id/file", pdfBody, billController.saveFile);
