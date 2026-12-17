import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pool } from "../config/postgres";

async function main(): Promise<void> {
  const sql = readFileSync(resolve(__dirname, "../../sql/schema.sql"), "utf8");
  await pool.query(sql);
  console.log("Database schema is up to date");
}

main()
  .catch((err: unknown) => {
    console.error("Migration failed", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
