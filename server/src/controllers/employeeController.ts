import { Request, Response } from "express";
import { pool, withTransaction } from "../config/db";
import { PROFICIENCY_LEVELS } from "../constants";
import { AppError } from "../utils/AppError";
import { findOrCreateSkill, getEmployeeProfile, getEmployeeSkills } from "../utils/queries";
import {
  getBody,
  isUniqueViolation,
  optionalString,
  parseId,
  requireOneOf,
  requireSkillName,
  requireString,
} from "../utils/validators";

// Every query below filters by req.user.employeeId (taken from the verified login),
// so an employee can never read or change someone else's records.

// GET /api/employee/dashboard
export async function getDashboard(req: Request, res: Response) {
  const employeeId = req.user!.employeeId;

  const [profile, skills, jobs, applications, recent] = await Promise.all([
    getEmployeeProfile(pool, employeeId),
    getEmployeeSkills(pool, employeeId),
    pool.query("SELECT COUNT(*)::int AS count FROM job_postings WHERE status = 'Published'"),
    pool.query("SELECT COUNT(*)::int AS count FROM applications WHERE employee_id = $1", [
      employeeId,
    ]),
    pool.query(
      `SELECT a.id, j.title AS job_title, a.status, a.applied_at
       FROM applications a
       JOIN job_postings j ON j.id = a.job_id
       WHERE a.employee_id = $1
       ORDER BY a.applied_at DESC
       LIMIT 5`,
      [employeeId]
    ),
  ]);

  // Profile completion: 4 simple checks, 25% each.
  const checks = [
    Boolean(profile?.phone),
    Boolean(profile?.job_title),
    Boolean(profile?.department_id),
    skills.length > 0,
  ];
  const profileCompletion = (checks.filter(Boolean).length / checks.length) * 100;

  res.json({
    name: req.user!.name,
    available_jobs: jobs.rows[0].count,
    applications_count: applications.rows[0].count,
    skills_count: skills.length,
    profile_completion: profileCompletion,
    recent_applications: recent.rows,
  });
}

// GET /api/employee/profile
export async function getProfile(req: Request, res: Response) {
  const profile = await getEmployeeProfile(pool, req.user!.employeeId);
  const skills = await getEmployeeSkills(pool, req.user!.employeeId);
  res.json({ profile, skills });
}

// PUT /api/employee/profile
// Employees can edit their name, phone and job title.
// Department and manager are controlled by HR.
export async function updateProfile(req: Request, res: Response) {
  const body = getBody(req.body);
  const name = requireString(body.name, "name", 2, 100);
  const phone = optionalString(body.phone, "phone", 30);
  const jobTitle = optionalString(body.job_title, "job_title", 100);

  if (phone !== null && !/^[0-9+\-() ]+$/.test(phone)) {
    throw new AppError(400, "phone may only contain digits, spaces and + - ( )");
  }

  await withTransaction(async (client) => {
    await client.query("UPDATE users SET name = $1 WHERE id = $2", [name, req.user!.id]);
    await client.query("UPDATE employees SET phone = $1, job_title = $2 WHERE id = $3", [
      phone,
      jobTitle,
      req.user!.employeeId,
    ]);
  });

  const profile = await getEmployeeProfile(pool, req.user!.employeeId);
  res.json({ profile });
}

// GET /api/employee/skills
export async function listMySkills(req: Request, res: Response) {
  res.json({ skills: await getEmployeeSkills(pool, req.user!.employeeId) });
}

// POST /api/employee/skills   body: { skill_name, proficiency_level }
// If the skill name is new, it is added to the skills catalog automatically.
export async function addSkill(req: Request, res: Response) {
  const body = getBody(req.body);
  const skillName = requireSkillName(body.skill_name);
  const level = requireOneOf(body.proficiency_level, PROFICIENCY_LEVELS, "proficiency_level");

  const skillId = await findOrCreateSkill(pool, skillName);

  try {
    await pool.query(
      "INSERT INTO employee_skills (employee_id, skill_id, proficiency_level) VALUES ($1, $2, $3)",
      [req.user!.employeeId, skillId, level]
    );
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new AppError(409, "You already have this skill. Edit it instead.");
    }
    throw err;
  }

  const skills = await getEmployeeSkills(pool, req.user!.employeeId);
  res.status(201).json({ skill: skills.find((s) => s.skill_id === skillId) });
}

// PUT /api/employee/skills/:id   body: { proficiency_level }
export async function updateSkill(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const level = requireOneOf(
    getBody(req.body).proficiency_level,
    PROFICIENCY_LEVELS,
    "proficiency_level"
  );

  // "AND employee_id = ..." makes sure the skill belongs to the logged-in employee.
  const result = await pool.query(
    "UPDATE employee_skills SET proficiency_level = $1 WHERE id = $2 AND employee_id = $3",
    [level, id, req.user!.employeeId]
  );
  if (result.rowCount === 0) throw new AppError(404, "Skill not found");

  const skills = await getEmployeeSkills(pool, req.user!.employeeId);
  res.json({ skill: skills.find((s) => s.id === id) });
}

// DELETE /api/employee/skills/:id
export async function deleteSkill(req: Request, res: Response) {
  const id = parseId(req.params.id);

  const result = await pool.query(
    "DELETE FROM employee_skills WHERE id = $1 AND employee_id = $2",
    [id, req.user!.employeeId]
  );
  if (result.rowCount === 0) throw new AppError(404, "Skill not found");

  res.json({ message: "Skill removed" });
}
