import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { sendError } from "../utils/response.js";

export class ApiError extends Error {
  statusCode: number;
  details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(_req: Request, res: Response) {
  return sendError(res, "API endpoint not found", 404);
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return sendError(res, err.message, err.statusCode, err.details);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return sendError(res, "Uploaded file exceeds the 5 MB size limit.", 400);
    }
    return sendError(res, err.message, 400);
  }

  if (err && typeof err === "object" && "code" in err) {
    const mysqlErr = err as { code?: string; message?: string };
    if (mysqlErr.code === "ER_DUP_ENTRY") {
      return sendError(res, "A record with this unique value already exists.", 409);
    }
    if (mysqlErr.code === "ER_NO_REFERENCED_ROW_2") {
      return sendError(res, "Referenced record does not exist.", 400);
    }
    if (mysqlErr.code === "ER_ROW_IS_REFERENCED_2") {
      return sendError(
        res,
        "This record is referenced by existing duty records and cannot be deleted.",
        409,
      );
    }
    if (mysqlErr.code === "ECONNREFUSED" || mysqlErr.code === "ER_ACCESS_DENIED_ERROR") {
      return sendError(res, "Database connection failed. Check MySQL configuration.", 503);
    }
  }

  console.error("Unhandled API error:", err);
  const message =
    process.env.NODE_ENV === "production"
      ? "Internal server error"
      : err instanceof Error
        ? err.message
        : "Internal server error";
  return sendError(res, message, 500);
}
