import "dotenv/config";
import { pool, withTransaction } from "../config/db";
import { Role } from "../constants";
import { createUserWithEmployee, hashPassword } from "../utils/createUser";

// npm run db:seed -> adds demo data. Safe to run again (existing rows are skipped).
// Everything here is fictional demo data for the university presentation.

const DEPARTMENTS = ["Software Engineering", "Design", "IT", "Human Resources"];

const SKILLS = [
  "HTML", "CSS", "JavaScript", "TypeScript", "React", "Node.js",
  "Python", "SQL", "Git", "Figma", "Communication", "Project Management",
];

const DEMO_PASSWORD_NOTE = "see README";

async function main() {
  for (const name of DEPARTMENTS) {
    await pool.query("INSERT INTO departments (name) VALUES ($1) ON CONFLICT (name) DO NOTHING", [name]);
  }
  for (const name of SKILLS) {
    await pool.query("INSERT INTO skills (name) VALUES ($1) ON CONFLICT (LOWER(name)) DO NOTHING", [name]);
  }

  const departmentIds = new Map<string, number>();
  const departments = await pool.query("SELECT id, name FROM departments");
  for (const row of departments.rows) departmentIds.set(row.name, row.id);

  // The manager is created first so the employee can be assigned to them.
  const managerId = await ensureUser({
    name: "Ali Raza",
    email: "manager@talentorbit.test",
    password: "Manager@123",
    role: "MANAGER",
    department: "Software Engineering",
    jobTitle: "Engineering Manager",
  });

  await ensureUser({
    name: "Hira Malik",
    email: "hr@talentorbit.test",
    password: "Hr@12345",
    role: "HR_ADMIN",
    department: "Human Resources",
    jobTitle: "HR Manager",
  });

  await ensureUser({
    name: "Sara Khan",
    email: "employee@talentorbit.test",
    password: "Employee@123",
    role: "EMPLOYEE",
    department: "Software Engineering",
    jobTitle: "Junior Developer",
    managerId,
  });

  console.log(`Seed finished (${DEMO_PASSWORD_NOTE}).`);

  async function ensureUser(input: {
    name: string;
    email: string;
    password: string;
    role: Role;
    department: string;
    jobTitle: string;
    managerId?: number;
  }): Promise<number> {
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [input.email]);
    if (existing.rows[0]) {
      console.log(`  exists:  ${input.email}`);
      return existing.rows[0].id;
    }

    const passwordHash = await hashPassword(input.password);
    const { user } = await withTransaction((client) =>
      createUserWithEmployee(client, {
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
        departmentId: departmentIds.get(input.department),
        managerId: input.managerId,
        jobTitle: input.jobTitle,
      })
    );
    console.log(`  created: ${input.email} (${input.role})`);
    return user.id;
  }
}

main()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
