import { Request, Response } from "express";
import { pool, withTransaction } from "../config/db";
import { APPLICATION_STATUSES, FINAL_STATUSES } from "../constants";
import { AppError } from "../utils/AppError";
import { getApplicationDetailOrFail } from "../utils/applicationDetail";
import { calculateMatch } from "../utils/matchScore";
import { assertIsManager, getJobSkillsByJob, getSkillsByEmployee } from "../utils/queries";
import { getBody, optionalId, parseId, queryString, requireOneOf } from "../utils/validators";

// HR admin: view all applications, assign managers, make the final decision.

// GET /api/hr/applications?status=Submitted&job_id=3
export async function listApplications(req: Request, res: Response) {
  const status = queryString(req.query.status);
  const jobId = queryString(req.query.job_id);

  const params: unknown[] = [];
  const conditions: string[] = [];
  if (status) {
    params.push(requireOneOf(status, APPLICATION_STATUSES, "status"));
    conditions.push(`a.status = $${params.length}`);
  }
  if (jobId) {
    params.push(parseId(jobId, "job_id"));
    conditions.push(`a.job_id = $${params.length}`);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool.query(
    `SELECT a.id, a.status, a.applied_at, a.job_id, j.title AS job_title,
            a.employee_id, u.name AS employee_name, ed.name AS employee_department,
            a.assigned_manager_id, am.name AS assigned_manager_name,
            r.recommendation
     FROM applications a
     JOIN job_postings j ON j.id = a.job_id
     JOIN employees e ON e.id = a.employee_id
     JOIN users u ON u.id = e.user_id
     LEFT JOIN departments ed ON ed.id = e.department_id
     LEFT JOIN users am ON am.id = a.assigned_manager_id
     LEFT JOIN application_reviews r ON r.application_id = a.id
     ${where}
     ORDER BY a.applied_at DESC`,
    params
  );

  // Match percentage for every row (2 extra queries in total, not one per row)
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

// GET /api/hr/applications/:id
// Applicant profile and skills, job requirements, match result and the manager's review.
export async function getApplication(req: Request, res: Response) {
  const application = await getApplicationDetailOrFail(pool, parseId(req.params.id));
  res.json({ application });
}

// PATCH /api/hr/applications/:id/assign   body: { manager_id }   (manager_id = the manager's user id)
// Moves the application to "Under Review".
export async function assignManager(req: Request, res: Response) {
  const applicationId = parseId(req.params.id);
  const managerId = optionalId(getBody(req.body).manager_id, "manager_id");
  if (managerId === null) throw new AppError(400, "manager_id is required");

  await withTransaction(async (client) => {
    // FOR UPDATE locks the row so two HR admins cannot change it at the same moment.
    const result = await client.query(
      "SELECT status, assigned_manager_id FROM applications WHERE id = $1 FOR UPDATE",
      [applicationId]
    );
    const application = result.rows[0];
    if (!application) throw new AppError(404, "Application not found");
    if ((FINAL_STATUSES as readonly string[]).includes(application.status)) {
      throw new AppError(409, "A final decision was already made for this application");
    }

    await assertIsManager(client, managerId);

    // A new manager starts with a clean review; the old manager's review is removed.
    if (application.assigned_manager_id !== managerId) {
      await client.query("DELETE FROM application_reviews WHERE application_id = $1", [
        applicationId,
      ]);
    }

    await client.query(
      "UPDATE applications SET assigned_manager_id = $1, status = 'Under Review' WHERE id = $2",
      [managerId, applicationId]
    );
  });

  res.json({ application: await getApplicationDetailOrFail(pool, applicationId) });
}

// PATCH /api/hr/applications/:id/status   body: { status: "Selected" | "Rejected" }
// Only HR makes the final decision. The skill-match score never decides anything by itself.
export async function setFinalStatus(req: Request, res: Response) {
  const applicationId = parseId(req.params.id);
  const status = requireOneOf(getBody(req.body).status, FINAL_STATUSES, "status");

  const result = await pool.query("UPDATE applications SET status = $1 WHERE id = $2", [
    status,
    applicationId,
  ]);
  if (result.rowCount === 0) throw new AppError(404, "Application not found");

  res.json({ application: await getApplicationDetailOrFail(pool, applicationId) });
}
