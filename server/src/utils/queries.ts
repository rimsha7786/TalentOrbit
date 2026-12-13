import { Db } from "../config/db";
import { ProficiencyLevel } from "../constants";
import { AppError } from "./AppError";
import { OwnedSkill, RequiredSkill } from "./matchScore";

// Reusable database queries shared by the employee, HR and manager controllers.

// Finds a skill by name (ignoring upper/lower case) or creates it. Returns the skill id.
export async function findOrCreateSkill(db: Db, name: string): Promise<number> {
  const result = await db.query(
    `INSERT INTO skills (name) VALUES ($1)
     ON CONFLICT (LOWER(name)) DO UPDATE SET name = skills.name
     RETURNING id`,
    [name]
  );
  return result.rows[0].id;
}

// An employee's skills, for showing on screen. "id" is the employee_skills row id.
export async function getEmployeeSkills(db: Db, employeeId: number) {
  const result = await db.query(
    `SELECT es.id, es.skill_id, s.name AS skill_name, es.proficiency_level
     FROM employee_skills es
     JOIN skills s ON s.id = es.skill_id
     WHERE es.employee_id = $1
     ORDER BY s.name`,
    [employeeId]
  );
  return result.rows as {
    id: number;
    skill_id: number;
    skill_name: string;
    proficiency_level: ProficiencyLevel;
  }[];
}

// The skills a job requires.
export async function getJobSkills(db: Db, jobId: number) {
  const result = await db.query(
    `SELECT js.skill_id, s.name AS skill_name, js.required_level
     FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = $1
     ORDER BY s.name`,
    [jobId]
  );
  return result.rows as RequiredSkill[];
}

// Same as getJobSkills but for many jobs at once (one query instead of many).
export async function getJobSkillsByJob(db: Db, jobIds: number[]) {
  const map = new Map<number, RequiredSkill[]>();
  if (jobIds.length === 0) return map;

  const result = await db.query(
    `SELECT js.job_id, js.skill_id, s.name AS skill_name, js.required_level
     FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = ANY($1::int[])
     ORDER BY s.name`,
    [jobIds]
  );
  for (const row of result.rows) {
    const list = map.get(row.job_id) ?? [];
    list.push(row);
    map.set(row.job_id, list);
  }
  return map;
}

// Skills of many employees at once, grouped by employee id.
export async function getSkillsByEmployee(db: Db, employeeIds: number[]) {
  const map = new Map<number, OwnedSkill[]>();
  if (employeeIds.length === 0) return map;

  const result = await db.query(
    `SELECT employee_id, skill_id, proficiency_level
     FROM employee_skills
     WHERE employee_id = ANY($1::int[])`,
    [employeeIds]
  );
  for (const row of result.rows) {
    const list = map.get(row.employee_id) ?? [];
    list.push(row);
    map.set(row.employee_id, list);
  }
  return map;
}

// Basic profile of one employee record (no password hash, ever).
export async function getEmployeeProfile(db: Db, employeeId: number) {
  const result = await db.query(
    `SELECT e.id AS employee_id, u.id AS user_id, u.name, u.email, u.role,
            e.job_title, e.phone,
            e.department_id, d.name AS department_name,
            e.manager_id, m.name AS manager_name
     FROM employees e
     JOIN users u ON u.id = e.user_id
     LEFT JOIN departments d ON d.id = e.department_id
     LEFT JOIN users m ON m.id = e.manager_id
     WHERE e.id = $1`,
    [employeeId]
  );
  return result.rows[0] as
    | {
        employee_id: number;
        user_id: number;
        name: string;
        email: string;
        role: string;
        job_title: string | null;
        phone: string | null;
        department_id: number | null;
        department_name: string | null;
        manager_id: number | null;
        manager_name: string | null;
      }
    | undefined;
}

export async function assertDepartmentExists(db: Db, departmentId: number) {
  const result = await db.query("SELECT 1 FROM departments WHERE id = $1", [departmentId]);
  if (result.rowCount === 0) throw new AppError(400, "department_id does not exist");
}

// The given user id must belong to a user whose role is MANAGER.
export async function assertIsManager(db: Db, userId: number, field = "manager_id") {
  const result = await db.query("SELECT 1 FROM users WHERE id = $1 AND role = 'MANAGER'", [userId]);
  if (result.rowCount === 0) throw new AppError(400, `${field} must be the id of a MANAGER user`);
}
