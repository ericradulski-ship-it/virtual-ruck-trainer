import { createRequire } from "module";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const require = createRequire(import.meta.url);
const { Pool } = require("pg");

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const client = await pool.connect();
  try {
    const { rows } = await client.query("SELECT COUNT(*) FROM programs");
    if (parseInt(rows[0].count) > 0) {
      console.log("Database already seeded, skipping.");
      return;
    }

    const sql = readFileSync(path.join(__dirname, "src/seed.sql"), "utf-8");
    const statements = sql
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("INSERT"));

    console.log(`Running ${statements.length} INSERT statements...`);
    await client.query("BEGIN");
    for (const stmt of statements) {
      await client.query(stmt);
    }
    await client.query(
      "SELECT setval('programs_id_seq', (SELECT MAX(id) FROM programs))",
    );
    await client.query(
      "SELECT setval('workouts_id_seq', (SELECT MAX(id) FROM workouts))",
    );
    await client.query("COMMIT");
    console.log("Seeding complete!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Seed failed:", err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
