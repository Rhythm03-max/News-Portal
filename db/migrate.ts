import { readFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. Run with: tsx --env-file=.env db/migrate.ts");
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const schemaPath = path.join(process.cwd(), "db", "schema.sql");
    const sql = await readFile(schemaPath, "utf8");
    await pool.query(sql);
    const tables = await pool.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = 'public' ORDER BY table_name`,
    );
    console.log(
      `Migration complete. Tables: ${tables.rows.map((r) => r.table_name).join(", ")}`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
