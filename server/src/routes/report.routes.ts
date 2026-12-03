import { Router } from "express";
import * as reportController from "../controllers/report.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/expenses", reportController.expenses);

export default router;
