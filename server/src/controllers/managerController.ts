import { Request, Response } from "express";
import { pool } from "../config/db";
import { RECOMMENDATIONS } from "../constants";
import { AppError } from "../utils/AppError";
import { getApplicationDetailOrFail } from "../utils/applicationDetail";
import { calculateMatch } from "../utils/matchScore";
import { getJobSkillsByJob, getSkillsByEmployee } from "../utils/queries";
import { getBody, optionalString, parseId, requireOneOf } from "../utils/validators";

// Manager: sees only their own team and the applications HR assigned to them.
// Mounted behind authenticate + requireRole("MANAGER").
// If an application is not assigned to this manager we answer 404 ("not found"),
// so a manager cannot even find out that other applications exist.

// GET /api/manager/dashboard
export async function getDashboard(req: Request, res: Response) {
  const managerId = req.user!.id;

  const [counts, pending] = await Promise.all([
    pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM applications WHERE assigned_manager_id = $1) AS assigned_reviews,
         (SELECT COUNT(*)::int FROM applications a
           WHERE a.assigned_manager_id = $1 AND a.status = 'Under Review'
             AND NOT EXISTS (SELECT 1 FROM application_reviews r
                             WHERE r.application_id = a.id)) AS pending_reviews,
         (SELECT COUNT(*)::int FROM employees WHERE manager_id = $1) AS team_members`,
      [managerId]
    ),
    pool.query(
      `SELECT a.id, u.name AS employee_name, j.title AS job_title, a.status, a.applied_at
       FROM applications a
       JOIN job_postings j ON j.id = a.job_id
       JOIN employees e ON e.id = a.employee_id
       JOIN users u ON u.id = e.user_id
       WHERE a.assigned_manager_id = $1 AND a.status = 'Under Review'
         AND NOT EXISTS (SELECT 1 FROM application_reviews r WHERE r.application_id = a.id)
       ORDER BY a.applied_at DESC
       LIMIT 5`,
      [managerId]
    ),
  ]);

  res.json({ ...counts.rows[0], recent_pending_reviews: pending.rows });
}

// GET /api/manager/team   (employees whose manager is the logged-in manager)
export async function listTeam(req: Request, res: Response) {
  const result = await pool.query(
    `SELECT e.id AS employee_id, u.name, u.email, e.job_title, d.name AS department_name
     FROM employees e
     JOIN users u ON u.id = e.user_id
     LEFT JOIN departments d ON d.id = e.department_id
     WHERE e.manager_id = $1
     ORDER BY u.name`,
    [req.user!.id]
  );
  res.json({ team: result.rows });
}

// GET /api/manager/applications   (only applications assigned to this manager)
export async function listAssignedApplications(req: Request, res: Response) {
  const result = await pool.query(
    `SELECT a.id, a.status, a.applied_at, a.job_id, j.title AS job_title,
            a.employee_id, u.name AS employee_name,
            r.recommendation, (r.id IS NOT NULL) AS has_review
     FROM applications a
     JOIN job_postings j ON j.id = a.job_id
     JOIN employees e ON e.id = a.employee_id
     JOIN users u ON u.id = e.user_id
     LEFT JOIN application_reviews r ON r.application_id = a.id
     WHERE a.assigned_manager_id = $1
     ORDER BY a.applied_at DESC`,
    [req.user!.id]
  );

  const requiredByJob = await getJobSkillsByJob(pool, [...new Set(result.rows.map((r) => r.job_id))]);
  const skillsByEmployee = await getSkillsByEmployee(pool, [
    ...new Set(result.rows.map((r) => r.employee_id)),
  ]);

  const applications = result.rows.map((row) => ({
    ...row,
    match_percentage: calculateMatch(
      requiredByJob.get(row.job_id) ?? [],
      skillsByEmployee.get(row.employee_id) ?? []
    ).percentage,
  }));

  res.json({ applications });
}

// GET /api/manager/applications/:id
// Applicant name, title, department and skills (no email or phone), job requirements,
// match result and the review saved so far.
export async function getAssignedApplication(req: Request, res: Response) {
  const application = await getApplicationDetailOrFail(pool, parseId(req.params.id), {
    forManagerId: req.user!.id,
  });
  res.json({ application });
}

// PUT /api/manager/applications/:id/review   body: { recommendation, comments? }
// Creates the review, or updates it if the manager already saved one.
export async function saveReview(req: Request, res: Response) {
  const applicationId = parseId(req.params.id);
  const body = getBody(req.body);
  const recommendation = requireOneOf(body.recommendation, RECOMMENDATIONS, "recommendation");
  const comments = optionalString(body.comments, "comments", 2000) ?? "";

  // The application must be assigned to THIS manager.
  const result = await pool.query(
    "SELECT status FROM applications WHERE id = $1 AND assigned_manager_id = $2",
    [applicationId, req.user!.id]
  );
  const application = result.rows[0];
  if (!application) throw new AppError(404, "Application not found");
  if (application.status !== "Under Review") {
    throw new AppError(409, "HR has already made a final decision on this application");
  }

  await pool.query(
    `INSERT INTO application_reviews (application_id, manager_id, comments, recommendation)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (application_id)
     DO UPDATE SET comments = EXCLUDED.comments,
                   recommendation = EXCLUDED.recommendation,
                   manager_id = EXCLUDED.manager_id,
                   reviewed_at = NOW()`,
    [applicationId, req.user!.id, comments, recommendation]
  );

  const application_ = await getApplicationDetailOrFail(pool, applicationId, {
    forManagerId: req.user!.id,
  });
  res.json({ review: application_.review });
}
