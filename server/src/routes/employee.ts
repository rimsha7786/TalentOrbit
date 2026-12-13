import { Router } from "express";
import {
  addSkill,
  deleteSkill,
  getDashboard,
  getProfile,
  listMySkills,
  updateProfile,
  updateSkill,
} from "../controllers/employeeController";
import {
  applyToJob,
  getJob,
  listJobs,
  listMyApplications,
} from "../controllers/employeeJobController";

// Mounted in app.ts behind authenticate + requireRole("EMPLOYEE").
const router = Router();

router.get("/dashboard", getDashboard);

router.get("/profile", getProfile);
router.put("/profile", updateProfile);

router.get("/skills", listMySkills);
router.post("/skills", addSkill);
router.put("/skills/:id", updateSkill);
router.delete("/skills/:id", deleteSkill);

router.get("/jobs", listJobs);
router.get("/jobs/:id", getJob);
router.post("/jobs/:id/apply", applyToJob);

router.get("/applications", listMyApplications);

export default router;
