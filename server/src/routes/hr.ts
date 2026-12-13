import { Router } from "express";
import {
  assignManager,
  getApplication,
  listApplications,
  setFinalStatus,
} from "../controllers/hrApplicationController";
import {
  changeRole,
  createDepartment,
  createUser,
  getDashboard,
  getEmployee,
  listEmployees,
  updateEmployee,
} from "../controllers/hrController";
import {
  createJob,
  deleteJob,
  getJob,
  listJobs,
  setJobStatus,
  updateJob,
} from "../controllers/hrJobController";

// Mounted in app.ts behind authenticate + requireRole("HR_ADMIN").
const router = Router();

router.get("/dashboard", getDashboard);

router.get("/employees", listEmployees);
router.get("/employees/:id", getEmployee);
router.put("/employees/:id", updateEmployee);
router.patch("/employees/:id/role", changeRole);
router.post("/users", createUser);
router.post("/departments", createDepartment);

router.get("/jobs", listJobs);
router.post("/jobs", createJob);
router.get("/jobs/:id", getJob);
router.put("/jobs/:id", updateJob);
router.patch("/jobs/:id/status", setJobStatus);
router.delete("/jobs/:id", deleteJob);

router.get("/applications", listApplications);
router.get("/applications/:id", getApplication);
router.patch("/applications/:id/assign", assignManager);
router.patch("/applications/:id/status", setFinalStatus);

export default router;
