import postgres from "postgres";
import { readFileSync } from "fs";
import { join } from "path";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl, { max: 1 });

async function runMigration() {
  console.log("=== EXECUTING UUID MIGRATION ON POSTGRESQL ===");
  const sqlFile = join(__dirname, "migrate-to-uuid.sql");
  const sqlContent = readFileSync(sqlFile, "utf-8");

  try {
    console.log("Executing SQL transaction...");
    await sql.unsafe(sqlContent);
    console.log("✅ Migration transaction committed successfully!");

    // Verification
    console.log("\n--- VERIFYING COLUMN TYPES ---");
    const cols = await sql`
      SELECT table_name, column_name, data_type, udt_name, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' 
        AND (column_name = 'id' OR column_name LIKE '%_id')
      ORDER BY table_name, column_name;
    `;
    for (const c of cols) {
      console.log(`  ${c.table_name}.${c.column_name}: ${c.data_type} (${c.udt_name}) | default: ${c.column_default}`);
    }

    console.log("\n--- VERIFYING FOREIGN KEYS ---");
    const fks = await sql`
      SELECT
        tc.table_name AS source_table,
        kcu.column_name AS source_column,
        ccu.table_name AS target_table,
        ccu.column_name AS target_column,
        rc.delete_rule,
        tc.constraint_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.referential_constraints AS rc
        ON tc.constraint_name = rc.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
      ORDER BY tc.table_name, kcu.column_name;
    `;
    for (const fk of fks) {
      console.log(`  FK: ${fk.source_table}.${fk.source_column} -> ${fk.target_table}.${fk.target_column} (ON DELETE ${fk.delete_rule})`);
    }

    console.log("\n--- VERIFYING USERS TABLE ---");
    const users = await sql`SELECT id, name, email FROM users LIMIT 3`;
    console.log("  Users:", users);

  } catch (err) {
    console.error("❌ Migration failed:", err);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

runMigration();
