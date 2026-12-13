import { Pool, PoolClient } from "pg";

// One shared connection pool for the whole app.
// DATABASE_URL comes from the .env file (never hard-code credentials).
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 10000, // fail fast if PostgreSQL is not running
});

// Without this, an unexpected connection error could crash the server.
pool.on("error", (err) => {
  console.error("Unexpected database error:", err.message);
});

// Functions that only need to run queries accept either the pool or a transaction client.
export type Db = Pool | PoolClient;

// Runs several queries as ONE unit: either all succeed (COMMIT) or none do (ROLLBACK).
// Example: creating a user AND its employee row must not leave half-saved data.
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
