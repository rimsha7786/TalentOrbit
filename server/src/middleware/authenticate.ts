import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { pool } from "../config/db";
import { getJwtSecret } from "../config/jwt";
import { Role } from "../constants";
import { AppError } from "../utils/AppError";

// Checks the "Authorization: Bearer <token>" header on every protected route.
// 1. The token must be valid and not expired.
// 2. The user is then loaded FROM THE DATABASE, so the role we use is always the real,
//    current role. A role sent by the frontend (or stored in the token) is never trusted.
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new AppError(401, "Authentication required");
  }

  let userId: number;
  try {
    const payload = jwt.verify(header.slice(7), getJwtSecret(), { algorithms: ["HS256"] });
    if (typeof payload === "string" || typeof payload.userId !== "number") {
      throw new Error("bad payload");
    }
    userId = payload.userId;
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  const result = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, e.id AS employee_id
     FROM users u
     JOIN employees e ON e.user_id = u.id
     WHERE u.id = $1`,
    [userId]
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError(401, "Account no longer exists");
  }

  req.user = {
    id: row.id,
    employeeId: row.employee_id,
    name: row.name,
    email: row.email,
    role: row.role as Role,
  };
  next();
}
