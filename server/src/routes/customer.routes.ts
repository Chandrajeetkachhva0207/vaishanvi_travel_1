import { Router } from "express";
import * as customerController from "../controllers/customer.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { customerSchema } from "../validators/directory.validator.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/", customerController.list);
router.post("/", validateBody(customerSchema), customerController.create);
router.put("/:id", validateBody(customerSchema), customerController.update);
router.delete("/:id", customerController.remove);

export default router;
