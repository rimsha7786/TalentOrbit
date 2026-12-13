import { Router } from "express";
import { listDepartments, listSkills } from "../controllers/referenceController";
import { authenticate } from "../middleware/authenticate";

const router = Router();

router.get("/departments", authenticate, listDepartments);
router.get("/skills", authenticate, listSkills);

export default router;
