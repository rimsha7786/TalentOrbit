import { Request, Response } from "express";
import { pool } from "../config/db";

// Lists used by dropdowns on any screen. Available to every logged-in user.

// GET /api/departments
export async function listDepartments(_req: Request, res: Response) {
  const result = await pool.query("SELECT id, name FROM departments ORDER BY name");
  res.json({ departments: result.rows });
}

// GET /api/skills
export async function listSkills(_req: Request, res: Response) {
  const result = await pool.query("SELECT id, name FROM skills ORDER BY name");
  res.json({ skills: result.rows });
}
