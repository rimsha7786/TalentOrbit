import { Request, Response } from "express";
import { pool, withTransaction, Db } from "../config/db";
import { JOB_STATUSES, PROFICIENCY_LEVELS } from "../constants";
import { AppError } from "../utils/AppError";
import { assertDepartmentExists, findOrCreateSkill, getJobSkills } from "../utils/queries";
import {
  getBody,
  optionalId,
  parseId,
  queryString,
  requireOneOf,
  requireSkillName,
  requireString,
} from "../utils/validators";

// HR admin: create, edit, publish, close and delete job vacancies.

// Reads and checks the "skills" array: [{ skill_name, required_level }, ...]
function parseJobSkills(value: unknown) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new AppError(400, "skills must be an array");
  if (value.length > 30) throw new AppError(400, "A job can have at most 30 skills");

  const seen = new Set<string>();
  return value.map((item, index) => {
    const entry = getBody(item);
    const name = requireSkillName(entry.skill_name, `skills[${index}].skill_name`);
    const level = requireOneOf(
      entry.required_level,
      PROFICIENCY_LEVELS,
      `skills[${index}].required_level`
    );
    if (seen.has(name.toLowerCase())) {
      throw new AppError(400, `Skill "${name}" is listed more than once`);
    }
    seen.add(name.toLowerCase());
    return { name, level };
  });
}

// Replaces a job's required skills with the given list.
async function saveJobSkills(
  db: Db,
  jobId: number,
  skills: { name: string; level: string }[]
) {
  await db.query("DELETE FROM job_skills WHERE job_id = $1", [jobId]);
  for (const skill of skills) {
    const skillId = await findOrCreateSkill(db, skill.name);
    await db.query(
      "INSERT INTO job_skills (job_id, skill_id, required_level) VALUES ($1, $2, $3)",
      [jobId, skillId, skill.level]
    );
  }
}

// A job plus its required skills, or null if it does not exist.
async function loadJob(db: Db, jobId: number) {
  const result = await db.query(
    `SELECT j.id, j.title, j.description, j.status, j.created_at,
            j.department_id, d.name AS department_name, j.created_by
     FROM job_postings j
     LEFT JOIN departments d ON d.id = j.department_id
     WHERE j.id = $1`,
    [jobId]
  );
  if (!result.rows[0]) return null;
  return { ...result.rows[0], required_skills: await getJobSkills(db, jobId) };
}

// GET /api/hr/jobs?status=Published
export async function listJobs(req: Request, res: Response) {
  const status = queryString(req.query.status);
  const params: unknown[] = [];
  let where = "";
  if (status) {
    params.push(requireOneOf(status, JOB_STATUSES, "status"));
    where = "WHERE j.status = $1";
  }

  const result = await pool.query(
    `SELECT j.id, j.title, j.status, j.created_at,
            j.department_id, d.name AS department_name,
            (SELECT COUNT(*)::int FROM job_skills WHERE job_id = j.id) AS skills_count,
            (SELECT COUNT(*)::int FROM applications WHERE job_id = j.id) AS applications_count
     FROM job_postings j
     LEFT JOIN departments d ON d.id = j.department_id
     ${where}
     ORDER BY j.created_at DESC`,
    params
  );
  res.json({ jobs: result.rows });
}

// GET /api/hr/jobs/:id
export async function getJob(req: Request, res: Response) {
  const job = await loadJob(pool, parseId(req.params.id));
  if (!job) throw new AppError(404, "Job not found");
  res.json({ job });
}

// POST /api/hr/jobs
// body: { title, department_id, description, status?: "Draft" | "Published",
//         skills: [{ skill_name, required_level }] }
export async function createJob(req: Request, res: Response) {
  const body = getBody(req.body);

  const title = requireString(body.title, "title", 3, 150);
  const description = requireString(body.description, "description", 10, 5000);
  const departmentId = optionalId(body.department_id, "department_id");
  if (departmentId === null) throw new AppError(400, "department_id is required");
  const status = body.status === undefined ? "Draft" : requireOneOf(body.status, ["Draft", "Published"] as const, "status");
  const skills = parseJobSkills(body.skills);

  if (status === "Published" && skills.length === 0) {
    throw new AppError(400, "Add at least one required skill before publishing");
  }
  await assertDepartmentExists(pool, departmentId);

  const jobId = await withTransaction(async (client) => {
    const result = await client.query(
      `INSERT INTO job_postings (title, department_id, description, status, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [title, departmentId, description, status, req.user!.id]
    );
    await saveJobSkills(client, result.rows[0].id, skills);
    return result.rows[0].id as number;
  });

  res.status(201).json({ job: await loadJob(pool, jobId) });
}

// PUT /api/hr/jobs/:id
// body: { title, department_id, description, skills: [...] }   (skills are replaced)
// The status is changed separately with PATCH /api/hr/jobs/:id/status.
export async function updateJob(req: Request, res: Response) {
  const jobId = parseId(req.params.id);
  const body = getBody(req.body);

  const title = requireString(body.title, "title", 3, 150);
  const description = requireString(body.description, "description", 10, 5000);
  const departmentId = optionalId(body.department_id, "department_id");
  if (departmentId === null) throw new AppError(400, "department_id is required");
  const skills = parseJobSkills(body.skills);

  const existing = await pool.query("SELECT status FROM job_postings WHERE id = $1", [jobId]);
  if (!existing.rows[0]) throw new AppError(404, "Job not found");
  if (existing.rows[0].status === "Published" && skills.length === 0) {
    throw new AppError(400, "A published job needs at least one required skill");
  }
  await assertDepartmentExists(pool, departmentId);

  await withTransaction(async (client) => {
    await client.query(
      "UPDATE job_postings SET title = $1, department_id = $2, description = $3 WHERE id = $4",
      [title, departmentId, description, jobId]
    );
    await saveJobSkills(client, jobId, skills);
  });

  res.json({ job: await loadJob(pool, jobId) });
}

// PATCH /api/hr/jobs/:id/status   body: { status: "Published" | "Closed" }
export async function setJobStatus(req: Request, res: Response) {
  const jobId = parseId(req.params.id);
  const newStatus = requireOneOf(
    getBody(req.body).status,
    ["Published", "Closed"] as const,
    "status"
  );

  const result = await pool.query(
    `SELECT status, (SELECT COUNT(*)::int FROM job_skills WHERE job_id = $1) AS skills_count
     FROM job_postings WHERE id = $1`,
    [jobId]
  );
  const job = result.rows[0];
  if (!job) throw new AppError(404, "Job not found");

  if (job.status === newStatus) {
    throw new AppError(409, `Job is already ${newStatus}`);
  }
  if (newStatus === "Published" && job.skills_count === 0) {
    throw new AppError(400, "Add at least one required skill before publishing");
  }
  if (newStatus === "Closed" && job.status !== "Published") {
    throw new AppError(409, "Only published jobs can be closed");
  }

  await pool.query("UPDATE job_postings SET status = $1 WHERE id = $2", [newStatus, jobId]);
  res.json({ job: await loadJob(pool, jobId) });
}

// DELETE /api/hr/jobs/:id
// A job that already has applications cannot be deleted (close it instead),
// so application history is never lost by accident.
export async function deleteJob(req: Request, res: Response) {
  const jobId = parseId(req.params.id);

  const result = await pool.query(
    `SELECT (SELECT COUNT(*)::int FROM applications WHERE job_id = $1) AS applications_count
     FROM job_postings WHERE id = $1`,
    [jobId]
  );
  if (!result.rows[0]) throw new AppError(404, "Job not found");
  if (result.rows[0].applications_count > 0) {
    throw new AppError(409, "This job has applications and cannot be deleted. Close it instead.");
  }

  await pool.query("DELETE FROM job_postings WHERE id = $1", [jobId]);
  res.json({ message: "Job deleted" });
}
