
import { Pool, PoolClient } from "pg";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  // Suitable for Vercel serverless instances
  max: 1,

  // Automatically close unused connections
  idleTimeoutMillis: 10000,

  // Wait up to 10 seconds for a connection
  connectionTimeoutMillis: 10000,

  // Keep TCP connections healthy
  keepAlive: true,

  // Allow serverless processes to exit when idle
  allowExitOnIdle: true,
});

pool.on("error", (err) => {
  console.error("Unexpected database error:", err.message);
});

export type Db = Pool | PoolClient;

export async function withTransaction<T>(
  work: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Transaction rollback failed:", rollbackError);
    }
    throw err;
  } finally {
    client.release();
  }
}
