import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/AppError.js";

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validation failed",
      details: err.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  }

  if ("type" in err && err.type === "entity.too.large") {
    return res.status(413).json({ error: "File too large", code: "FILE_TOO_LARGE" });
  }

  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
}
