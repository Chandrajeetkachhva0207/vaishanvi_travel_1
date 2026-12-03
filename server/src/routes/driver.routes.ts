import { Router } from "express";
import * as driverController from "../controllers/driver.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { driverSchema } from "../validators/directory.validator.js";

const router = Router();

router.use(requireAuth);
router.get("/", driverController.list);
router.post("/", requireRole("admin"), validateBody(driverSchema), driverController.create);
router.put("/:id", requireRole("admin"), validateBody(driverSchema), driverController.update);
router.delete("/:id", requireRole("admin"), driverController.remove);

export default router;
