import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

// The last middleware. Every error in the app ends up here and becomes a JSON response
// like { "message": "..." }. Details of unexpected errors are only logged, never sent.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  // Errors we threw on purpose
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message });
  }

  const e = err as { type?: string; code?: string };

  // Broken or oversized JSON sent by the client
  if (e.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body is not valid JSON" });
  }
  if (e.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large" });
  }

  // Database errors that slipped past our own checks
  if (e.code === "23505") {
    return res.status(409).json({ message: "This record already exists" });
  }
  if (e.code === "23503") {
    return res.status(409).json({ message: "This record is linked to other data" });
  }
  if (e.code === "23514" || e.code === "22P02" || e.code === "22001") {
    return res.status(400).json({ message: "Invalid data" });
  }

  console.error("Unexpected error:", err);
  res.status(500).json({ message: "Something went wrong on the server" });
}
