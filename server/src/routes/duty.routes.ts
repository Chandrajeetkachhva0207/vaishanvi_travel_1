import { Router } from "express";
import * as dutyController from "../controllers/duty.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
  dutyWriteSchema,
  expenseSchema,
  fuelSchema,
  odometerSchema,
  signatureSchema,
} from "../validators/duty.validator.js";

const router = Router();

router.use(requireAuth);

router.get("/", dutyController.list);
router.get("/next-code", requireRole("admin"), dutyController.nextCode);
router.get("/:id", dutyController.getOne);

router.post("/", requireRole("admin"), validateBody(dutyWriteSchema), dutyController.create);
router.put("/:id", requireRole("admin"), validateBody(dutyWriteSchema), dutyController.update);
router.post("/:id/cancel", requireRole("admin"), dutyController.cancel);
router.delete("/:id", requireRole("admin"), dutyController.remove);

// Workflow actions available to admin and assigned driver (ownership enforced in service)
router.post("/:id/start", validateBody(odometerSchema), dutyController.start);
router.post("/:id/stop", validateBody(odometerSchema), dutyController.stop);
router.post("/:id/fuel", validateBody(fuelSchema), dutyController.addFuel);
router.delete("/:id/fuel/:fuelId", dutyController.deleteFuel);
router.post("/:id/expenses", validateBody(expenseSchema), dutyController.addExpense);
router.delete("/:id/expenses/:expenseId", dutyController.deleteExpense);
router.put("/:id/signature", validateBody(signatureSchema), dutyController.saveSignature);
router.post("/:id/complete", dutyController.complete);

export default router;
