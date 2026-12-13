import { AppError } from "./AppError";

// Small hand-written validators. Each one returns a clean value or throws a 400 error.
// Never trust req.body: always pass values through these first.

// req.body is undefined when no JSON was sent, so always go through this.
export function getBody(body: unknown): Record<string, unknown> {
  return typeof body === "object" && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}

// Reads ids from URLs like /jobs/:id. Must be a positive whole number.
export function parseId(value: unknown, field = "id"): number {
  const text = typeof value === "string" ? value : "";
  if (!/^\d+$/.test(text) || Number(text) < 1 || Number(text) > 2147483647) {
    throw new AppError(400, `${field} must be a positive whole number`);
  }
  return Number(text);
}

// Required text. Trims spaces and checks the length.
export function requireString(value: unknown, field: string, min: number, max: number): string {
  if (typeof value !== "string") {
    throw new AppError(400, `${field} is required`);
  }
  const text = value.trim();
  if (text.length < min || text.length > max) {
    throw new AppError(400, `${field} must be between ${min} and ${max} characters`);
  }
  return text;
}

// Optional text. Missing or empty becomes null.
export function optionalString(value: unknown, field: string, max: number): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new AppError(400, `${field} must be text`);
  const text = value.trim();
  if (text === "") return null;
  if (text.length > max) throw new AppError(400, `${field} must be at most ${max} characters`);
  return text;
}

export function requireEmail(value: unknown): string {
  const email = requireString(value, "email", 5, 255).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, "email is not a valid email address");
  }
  return email;
}

// bcrypt only reads the first 72 bytes, so we cap the length at 72.
export function requirePassword(value: unknown): string {
  if (typeof value !== "string" || value.length < 8 || value.length > 72) {
    throw new AppError(400, "password must be between 8 and 72 characters");
  }
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    throw new AppError(400, "password must contain at least one letter and one number");
  }
  return value;
}

// The value must be one of the allowed options (used for role, status, levels...).
export function requireOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new AppError(400, `${field} must be one of: ${allowed.join(", ")}`);
  }
  return value as T;
}

// For optional foreign keys such as department_id. Missing or null becomes null.
export function optionalId(value: unknown, field: string): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 2147483647) {
    throw new AppError(400, `${field} must be a positive whole number or null`);
  }
  return value;
}

// Reads an optional text filter from the query string (?search=abc).
export function queryString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

// Skill names: trimmed, single spaces, 1-50 characters.
export function requireSkillName(value: unknown, field = "skill_name"): string {
  return requireString(value, field, 1, 50).replace(/\s+/g, " ");
}

// PostgreSQL error code 23505 = a UNIQUE constraint was broken.
export function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "23505";
}
