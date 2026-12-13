import { Request, Response } from "express";
import { pool } from "../config/db";
import { AppError } from "../utils/AppError";
import { calculateMatch } from "../utils/matchScore";
import {
  getEmployeeSkills,
  getJobSkills,
  getJobSkillsByJob,
} from "../utils/queries";
import { isUniqueViolation, parseId, queryString } from "../utils/validators";

// GET /api/employee/jobs?search=react&department_id=2
// Published jobs only, each with the employee's match percentage.
export async function listJobs(req: Request, res: Response) {
  const employeeId = req.user!.employeeId;
  const search = queryString(req.query.search);
  const departmentId = queryString(req.query.department_id);

  const params: unknown[] = [employeeId];
  let filters = "";
  if (search) {
    params.push(`%${search}%`);
    filters += ` AND j.title ILIKE $${params.length}`;
  }
  if (departmentId) {
    params.push(parseId(departmentId, "department_id"));
    filters += ` AND j.department_id = $${params.length}`;
  }

  const jobsResult = await pool.query(
    `SELECT j.id, j.title, j.description, j.created_at,
            j.department_id, d.name AS department_name,
            EXISTS (SELECT 1 FROM applications a
                    WHERE a.job_id = j.id AND a.employee_id = $1) AS has_applied
     FROM job_postings j
     LEFT JOIN departments d ON d.id = j.department_id
     WHERE j.status = 'Published' ${filters}
     ORDER BY j.created_at DESC`,
    params
  );

  const mySkills = await getEmployeeSkills(pool, employeeId);
  const requiredByJob = await getJobSkillsByJob(
    pool,
    jobsResult.rows.map((j) => j.id)
  );

  const jobs = jobsResult.rows.map((job) => {
    const match = calculateMatch(requiredByJob.get(job.id) ?? [], mySkills);
    const { description, ...rest } = job;
    return {
      ...rest,
      short_description: description.length > 160 ? `${description.slice(0, 160)}...` : description,
      match_percentage: match.percentage,
    };
  });

  res.json({ jobs });
}

// GET /api/employee/jobs/:id
// Full details, required skills, and the match result (matching / weaker / missing skills).
export async function getJob(req: Request, res: Response) {
  const jobId = parseId(req.params.id);
  const employeeId = req.user!.employeeId;

  const jobResult = await pool.query(
    `SELECT j.id, j.title, j.description, j.created_at,
            j.department_id, d.name AS department_name,
            EXISTS (SELECT 1 FROM applications a
                    WHERE a.job_id = j.id AND a.employee_id = $2) AS has_applied
     FROM job_postings j
     LEFT JOIN departments d ON d.id = j.department_id
     WHERE j.id = $1 AND j.status = 'Published'`,
    [jobId, employeeId]
  );
  const job = jobResult.rows[0];
  if (!job) throw new AppError(404, "Job not found");

  const requiredSkills = await getJobSkills(pool, jobId);
  const mySkills = await getEmployeeSkills(pool, employeeId);

  res.json({
    job: { ...job, required_skills: requiredSkills },
    match: calculateMatch(requiredSkills, mySkills),
  });
}

// POST /api/employee/jobs/:id/apply
export async function applyToJob(req: Request, res: Response) {
  const jobId = parseId(req.params.id);

  const jobResult = await pool.query("SELECT status FROM job_postings WHERE id = $1", [jobId]);
  const job = jobResult.rows[0];
  if (!job) throw new AppError(404, "Job not found");
  if (job.status !== "Published") {
    throw new AppError(409, "This job is not open for applications");
  }

  try {
    const result = await pool.query(
      `INSERT INTO applications (job_id, employee_id)
       VALUES ($1, $2)
       RETURNING id, job_id, status, applied_at`,
      [jobId, req.user!.employeeId]
    );
    res.status(201).json({ application: result.rows[0] });
  } catch (err) {
    // The UNIQUE (job_id, employee_id) constraint blocks duplicates, even if two
    // requests arrive at the same moment.
    if (isUniqueViolation(err)) {
      throw new AppError(409, "You have already applied for this job");
    }
    throw err;
  }
}

// GET /api/employee/applications
// The employee sees the status only. Manager comments stay private.
export async function listMyApplications(req: Request, res: Response) {
  const result = await pool.query(
    `SELECT a.id, a.job_id, j.title AS job_title, d.name AS department_name,
            a.status, a.applied_at
     FROM applications a
     JOIN job_postings j ON j.id = a.job_id
     LEFT JOIN departments d ON d.id = j.department_id
     WHERE a.employee_id = $1
     ORDER BY a.applied_at DESC`,
    [req.user!.employeeId]
  );
  res.json({ applications: result.rows });
}
