import { Request, Response } from "express";
import { pool, withTransaction } from "../config/db";
import { APPLICATION_STATUSES, ROLES } from "../constants";
import { AppError } from "../utils/AppError";
import { createUserWithEmployee, hashPassword } from "../utils/createUser";
import {
  assertDepartmentExists,
  assertIsManager,
  getEmployeeProfile,
  getEmployeeSkills,
} from "../utils/queries";
import {
  getBody,
  isUniqueViolation,
  optionalId,
  optionalString,
  parseId,
  queryString,
  requireEmail,
  requireOneOf,
  requirePassword,
  requireString,
} from "../utils/validators";

// HR admin: dashboard, employees, accounts and departments.
// Mounted behind authenticate + requireRole("HR_ADMIN").

// GET /api/hr/dashboard
export async function getDashboard(_req: Request, res: Response) {
  const [users, jobs, applications, recent] = await Promise.all([
    pool.query("SELECT role, COUNT(*)::int AS count FROM users GROUP BY role"),
    pool.query("SELECT COUNT(*)::int AS count FROM job_postings WHERE status = 'Published'"),
    pool.query("SELECT status, COUNT(*)::int AS count FROM applications GROUP BY status"),
    pool.query(
      `SELECT a.id, u.name AS employee_name, j.title AS job_title, a.status, a.applied_at
       FROM applications a
       JOIN employees e ON e.id = a.employee_id
       JOIN users u ON u.id = e.user_id
       JOIN job_postings j ON j.id = a.job_id
       ORDER BY a.applied_at DESC
       LIMIT 5`
    ),
  ]);

  const usersByRole: Record<string, number> = { HR_ADMIN: 0, MANAGER: 0, EMPLOYEE: 0 };
  for (const row of users.rows) usersByRole[row.role] = row.count;

  const byStatus: Record<string, number> = {};
  for (const status of APPLICATION_STATUSES) byStatus[status] = 0;
  for (const row of applications.rows) byStatus[row.status] = row.count;

  res.json({
    total_employees: usersByRole.HR_ADMIN + usersByRole.MANAGER + usersByRole.EMPLOYEE,
    users_by_role: usersByRole,
    published_jobs: jobs.rows[0].count,
    total_applications: Object.values(byStatus).reduce((a, b) => a + b, 0),
    applications_by_status: byStatus,
    // Applications still waiting for a final decision
    awaiting_decision: byStatus["Submitted"] + byStatus["Under Review"],
    recent_applications: recent.rows,
  });
}

// GET /api/hr/employees?search=sara&role=EMPLOYEE&department_id=1
export async function listEmployees(req: Request, res: Response) {
  const search = queryString(req.query.search);
  const role = queryString(req.query.role);
  const departmentId = queryString(req.query.department_id);

  const params: unknown[] = [];
  const conditions: string[] = [];
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }
  if (role) {
    params.push(requireOneOf(role, ROLES, "role"));
    conditions.push(`u.role = $${params.length}`);
  }
  if (departmentId) {
    params.push(parseId(departmentId, "department_id"));
    conditions.push(`e.department_id = $${params.length}`);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool.query(
    `SELECT e.id AS employee_id, u.id AS user_id, u.name, u.email, u.role,
            e.job_title, e.phone, e.department_id, d.name AS department_name,
            e.manager_id, m.name AS manager_name, u.created_at
     FROM employees e
     JOIN users u ON u.id = e.user_id
     LEFT JOIN departments d ON d.id = e.department_id
     LEFT JOIN users m ON m.id = e.manager_id
     ${where}
     ORDER BY u.name`,
    params
  );
  res.json({ employees: result.rows });
}

// GET /api/hr/employees/:id   (:id is the employee_id)
export async function getEmployee(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const profile = await getEmployeeProfile(pool, id);
  if (!profile) throw new AppError(404, "Employee not found");

  res.json({ profile, skills: await getEmployeeSkills(pool, id) });
}

// PUT /api/hr/employees/:id
// Replaces the editable fields: name, job_title, phone, department_id, manager_id.
// A missing or null optional field clears it, so send all fields from the edit form.
export async function updateEmployee(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const body = getBody(req.body);

  const name = requireString(body.name, "name", 2, 100);
  const jobTitle = optionalString(body.job_title, "job_title", 100);
  const phone = optionalString(body.phone, "phone", 30);
  const departmentId = optionalId(body.department_id, "department_id");
  const managerId = optionalId(body.manager_id, "manager_id");

  if (phone !== null && !/^[0-9+\-() ]+$/.test(phone)) {
    throw new AppError(400, "phone may only contain digits, spaces and + - ( )");
  }

  const target = await getEmployeeProfile(pool, id);
  if (!target) throw new AppError(404, "Employee not found");

  if (departmentId !== null) await assertDepartmentExists(pool, departmentId);
  if (managerId !== null) {
    await assertIsManager(pool, managerId);
    if (managerId === target.user_id) {
      throw new AppError(400, "A person cannot be their own manager");
    }
  }

  await withTransaction(async (client) => {
    await client.query("UPDATE users SET name = $1 WHERE id = $2", [name, target.user_id]);
    await client.query(
      `UPDATE employees
       SET job_title = $1, phone = $2, department_id = $3, manager_id = $4
       WHERE id = $5`,
      [jobTitle, phone, departmentId, managerId, id]
    );
  });

  res.json({ profile: await getEmployeeProfile(pool, id) });
}

// PATCH /api/hr/employees/:id/role   body: { role }
// This is how an HR admin promotes someone to MANAGER or HR_ADMIN.
export async function changeRole(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const role = requireOneOf(getBody(req.body).role, ROLES, "role");

  const target = await getEmployeeProfile(pool, id);
  if (!target) throw new AppError(404, "Employee not found");

  if (target.user_id === req.user!.id) {
    throw new AppError(400, "You cannot change your own role");
  }

  // Do not leave team members or open reviews pointing at someone who stops being a manager.
  if (target.role === "MANAGER" && role !== "MANAGER") {
    const inUse = await pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM employees WHERE manager_id = $1) AS team_members,
         (SELECT COUNT(*)::int FROM applications
           WHERE assigned_manager_id = $1 AND status = 'Under Review') AS open_reviews`,
      [target.user_id]
    );
    const { team_members, open_reviews } = inUse.rows[0];
    if (team_members > 0 || open_reviews > 0) {
      throw new AppError(
        409,
        "This manager still has team members or open reviews. Reassign them first."
      );
    }
  }

  await pool.query("UPDATE users SET role = $1 WHERE id = $2", [role, target.user_id]);
  res.json({ profile: await getEmployeeProfile(pool, id) });
}

// POST /api/hr/users   body: { name, email, password, role, department_id?, manager_id?, job_title? }
// The secure way to create MANAGER and HR_ADMIN accounts (public sign-up can't).
export async function createUser(req: Request, res: Response) {
  const body = getBody(req.body);

  const name = requireString(body.name, "name", 2, 100);
  const email = requireEmail(body.email);
  const password = requirePassword(body.password);
  const role = requireOneOf(body.role, ROLES, "role");
  const departmentId = optionalId(body.department_id, "department_id");
  const managerId = optionalId(body.manager_id, "manager_id");
  const jobTitle = optionalString(body.job_title, "job_title", 100);

  if (departmentId !== null) await assertDepartmentExists(pool, departmentId);
  if (managerId !== null) await assertIsManager(pool, managerId);

  const passwordHash = await hashPassword(password);

  const { user, employeeId } = await withTransaction((client) =>
    createUserWithEmployee(client, {
      name,
      email,
      passwordHash,
      role,
      departmentId,
      managerId,
      jobTitle,
    })
  );

  res.status(201).json({ user, employee_id: employeeId });
}

// POST /api/hr/departments   body: { name }
export async function createDepartment(req: Request, res: Response) {
  const name = requireString(getBody(req.body).name, "name", 2, 100);

  try {
    const result = await pool.query(
      "INSERT INTO departments (name) VALUES ($1) RETURNING id, name",
      [name]
    );
    res.status(201).json({ department: result.rows[0] });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError(409, "This department already exists");
    throw err;
  }
}
