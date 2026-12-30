import express from "express";

/** The body is the PDF itself, one file per request. */
export const pdfBody = express.raw({ type: "application/pdf", limit: "10mb" });
