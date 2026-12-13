import bcrypt from "bcrypt";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { pool, withTransaction } from "../config/db";
import { getJwtSecret } from "../config/jwt";
import { AppError } from "../utils/AppError";
import { createUserWithEmployee, hashPassword } from "../utils/createUser";
import { getBody, requireEmail, requirePassword, requireString } from "../utils/validators";

// The token only stores the user id. The role is read from the database on every request.
function createToken(userId: number): string {
  return jwt.sign({ userId }, getJwtSecret(), { algorithm: "HS256", expiresIn: "8h" });
}

// Used when the email does not exist, so a missing email and a wrong password
// take the same time and give the same message.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password-1", 10);

// POST /api/auth/register  (public)
// Always creates an EMPLOYEE. Any "role" sent in the body is ignored.
export async function register(req: Request, res: Response) {
  const body = getBody(req.body);
  const name = requireString(body.name, "name", 2, 100);
  const email = requireEmail(body.email);
  const password = requirePassword(body.password);

  if (body.confirm_password !== undefined && body.confirm_password !== password) {
    throw new AppError(400, "Passwords do not match");
  }

  const passwordHash = await hashPassword(password);

  const { user } = await withTransaction((client) =>
    createUserWithEmployee(client, { name, email, passwordHash, role: "EMPLOYEE" })
  );

  res.status(201).json({ token: createToken(user.id), user });
}

// POST /api/auth/login  (public)
export async function login(req: Request, res: Response) {
  const body = getBody(req.body);
  const email = requireEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  const result = await pool.query(
    "SELECT id, name, email, role, password_hash FROM users WHERE email = $1",
    [email]
  );
  const row = result.rows[0];

  const passwordOk = await bcrypt.compare(password, row ? row.password_hash : DUMMY_HASH);
  if (!row || !passwordOk) {
    throw new AppError(401, "Invalid email or password");
  }

  res.json({
    token: createToken(row.id),
    user: { id: row.id, name: row.name, email: row.email, role: row.role },
  });
}

// POST /api/auth/logout  (logged in)
// JWTs are stateless, so logging out means the client deletes its token.
export function logout(_req: Request, res: Response) {
  res.json({ message: "Logged out. Delete the token on the client." });
}

// GET /api/auth/me  (logged in) - who am I? The frontend calls this on page refresh.
export function me(req: Request, res: Response) {
  const { id, name, email, role } = req.user!;
  res.json({ user: { id, name, email, role } });
}
