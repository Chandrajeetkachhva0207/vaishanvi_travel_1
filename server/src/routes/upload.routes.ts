import crypto from "node:crypto";
import fs from "node:fs";
import { Router } from "express";
import multer from "multer";
import { uploadsDir } from "../config/env.js";
import * as uploadController from "../controllers/upload.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errorHandler.js";

const MIME_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(uploadsDir, { recursive: true });
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = MIME_EXT[file.mimetype];
    if (!ext) {
      cb(new ApiError(400, "Choose a PNG, JPEG, or WebP image under 5 MB."), "");
      return;
    }
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!MIME_EXT[file.mimetype]) {
      cb(new ApiError(400, "Choose a PNG, JPEG, or WebP image under 5 MB."));
      return;
    }
    cb(null, true);
  },
});

const router = Router();

router.use(requireAuth);
router.post("/", upload.single("file"), uploadController.uploadReceipt);
router.get("/:filename", uploadController.serveUpload);

export default router;
