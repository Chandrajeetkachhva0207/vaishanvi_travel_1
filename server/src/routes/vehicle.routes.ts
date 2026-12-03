import { Router } from "express";
import * as vehicleController from "../controllers/vehicle.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { vehicleSchema } from "../validators/directory.validator.js";

const router = Router();

router.use(requireAuth);
router.get("/", vehicleController.list);
router.post("/", requireRole("admin"), validateBody(vehicleSchema), vehicleController.create);
router.put("/:id", requireRole("admin"), validateBody(vehicleSchema), vehicleController.update);
router.delete("/:id", requireRole("admin"), vehicleController.remove);

export default router;
