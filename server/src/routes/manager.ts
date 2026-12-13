import { Router } from "express";
import {
  getAssignedApplication,
  getDashboard,
  listAssignedApplications,
  listTeam,
  saveReview,
} from "../controllers/managerController";

// Mounted in app.ts behind authenticate + requireRole("MANAGER").
const router = Router();

router.get("/dashboard", getDashboard);
router.get("/team", listTeam);
router.get("/applications", listAssignedApplications);
router.get("/applications/:id", getAssignedApplication);
router.put("/applications/:id/review", saveReview);

export default router;
