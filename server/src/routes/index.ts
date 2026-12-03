import { Router } from "express";
import { verifyDatabaseConnection } from "../db/pool.js";
import { sendError, sendSuccess } from "../utils/response.js";
import authRoutes from "./auth.routes.js";
import customerRoutes from "./customer.routes.js";
import driverRoutes from "./driver.routes.js";
import dutyRoutes from "./duty.routes.js";
import reportRoutes from "./report.routes.js";
import uploadRoutes from "./upload.routes.js";
import vehicleRoutes from "./vehicle.routes.js";

const router = Router();

router.get("/health", async (_req, res) => {
  try {
    await verifyDatabaseConnection();
    return sendSuccess(res, { status: "ok", database: "connected" }, "Service healthy");
  } catch (error) {
    console.error("Healthcheck DB failure:", error);
    return sendError(res, "Database connection unavailable", 503);
  }
});

router.use("/auth", authRoutes);
router.use("/drivers", driverRoutes);
router.use("/vehicles", vehicleRoutes);
router.use("/customers", customerRoutes);
router.use("/duties", dutyRoutes);
router.use("/reports", reportRoutes);
router.use("/uploads", uploadRoutes);

export default router;
