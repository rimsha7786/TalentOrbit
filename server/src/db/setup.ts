import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pool } from "../config/db";

// npm run db:setup  -> create the tables (safe to repeat)
// npm run db:reset  -> DELETE all TalentOrbit tables and data, then create them again
const TABLES = [
  "application_reviews",
  "applications",
  "job_skills",
  "job_postings",
  "employee_skills",
  "skills",
  "employees",
  "departments",
  "users",
];

async function main() {
  if (process.argv.includes("--reset")) {
    for (const table of TABLES) {
      await pool.query(`DROP TABLE IF EXISTS ${table} CASCADE`);
    }
    console.log("Old tables dropped.");
  }

  const sql = readFileSync(join(__dirname, "schema.sql"), "utf8");
  await pool.query(sql);
  console.log("Database tables are ready.");
}

main()
  .catch((err) => {
    console.error("Database setup failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
