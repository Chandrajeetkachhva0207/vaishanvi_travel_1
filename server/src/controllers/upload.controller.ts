import fs from "node:fs";
import path from "node:path";
import type { Request, Response } from "express";
import { uploadsDir } from "../config/env.js";
import { ApiError } from "../middleware/errorHandler.js";
import { sendSuccess } from "../utils/response.js";

const SAFE_FILENAME_RE = /^[a-f0-9-]{36}\.(png|jpg|jpeg|webp)$/i;

export async function uploadReceipt(req: Request, res: Response) {
  if (!req.file) {
    throw new ApiError(400, "Choose a PNG, JPEG, or WebP image under 5 MB.");
  }
  return sendSuccess(res, { url: `/api/uploads/${req.file.filename}` }, "Receipt uploaded.", 201);
}

export async function serveUpload(req: Request, res: Response) {
  const filename = String(req.params.filename ?? "");
  if (!SAFE_FILENAME_RE.test(filename)) {
    throw new ApiError(400, "Invalid file identifier.");
  }

  const filePath = path.join(uploadsDir, filename);
  if (!fs.existsSync(filePath)) {
    throw new ApiError(404, "Receipt file not found.");
  }

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  return res.sendFile(filePath);
}
