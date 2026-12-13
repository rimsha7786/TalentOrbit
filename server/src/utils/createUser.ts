import bcrypt from "bcrypt";
import { Db } from "../config/db";
import { Role } from "../constants";
import { AppError } from "./AppError";
import { isUniqueViolation } from "./validators";

const SALT_ROUNDS = 10; // how much work bcrypt does; 10 is a common, safe default

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

type NewUser = {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  departmentId?: number | null;
  managerId?: number | null;
  jobTitle?: string | null;
};

// Creates the users row AND its employees row.
// Call this inside withTransaction() so both rows are saved together.
export async function createUserWithEmployee(db: Db, input: NewUser) {
  try {
    const userResult = await db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [input.name, input.email, input.passwordHash, input.role]
    );
    const user = userResult.rows[0];

    const employeeResult = await db.query(
      `INSERT INTO employees (user_id, department_id, manager_id, job_title)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [user.id, input.departmentId ?? null, input.managerId ?? null, input.jobTitle ?? null]
    );

    return { user, employeeId: employeeResult.rows[0].id as number };
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new AppError(409, "An account with this email already exists");
    }
    throw err;
  }
}
