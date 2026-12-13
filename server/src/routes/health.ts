import { Router } from "express";
import { pool } from "../config/db";

const router = Router();

// GET /api/health
// "server" is always ok if this code runs.
// "database" shows whether PostgreSQL could be reached.
router.get("/", async (_req, res) => {
  let database: "connected" | "unreachable" = "connected";

  try {
    await pool.query("SELECT 1");
  } catch (err) {
    database = "unreachable";
    console.error("Health check: database not reachable.", (err as Error).message);
  }

  res.json({
    server: "ok",
    database,
    time: new Date().toISOString(),
  });
});

export default router;
