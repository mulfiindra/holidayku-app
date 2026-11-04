import postgres from "postgres";
import { readFileSync } from "fs";
import { join } from "path";
import { validateDatabaseTarget } from "./db-target-validator";

/**
 * Holidayku — Database Initialization Runner
 *
 * Safety Policies Enforced:
 *   1. Strictly validates DATABASE_URL (protocol, host, db name).
 *   2. Blocks execution on remote hosts unless CONFIRM_REMOTE_DB=YES.
 *   3. Blocks execution in production unless CONFIRM_PRODUCTION_INIT=YES_I_AM_SURE.
 *   4. Fresh Database Validation: Blocks execution if database already has tables,
 *      unless ALLOW_EXISTING_DB_INIT=true is explicitly set.
 *   5. Transaction Safety: Baseline DDL runs inside a single atomic transaction.
 *      On any error, an explicit ROLLBACK is issued and the connection is closed.
 *   6. Credential Sanitization: Passwords are redacted in all logs.
 */

// 1. Validate target database before initiating any connection
const targetInfo = validateDatabaseTarget({ actionType: "init" });

console.log("=== HOLIDAYKU DATABASE INITIALIZATION ===");
console.log(`Target Database: ${targetInfo.sanitizedTarget}`);
console.log(`Environment:     ${targetInfo.isProduction ? "PRODUCTION" : "DEVELOPMENT"}`);
console.log(`Host Type:       ${targetInfo.isLocal ? "LOCAL" : "REMOTE"}`);

const sql = postgres(targetInfo.rawUrl, { max: 1 });

async function initDatabase() {
  // 2. Fresh Database Check: Verify if database already contains existing tables
  const existingTables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `;

  if (existingTables.length > 0) {
    console.warn(
      `\n⚠️  WARNING: Target database '${targetInfo.database}' already contains ${existingTables.length} tables:`
    );
    console.warn(existingTables.map((t) => `    - ${t.table_name}`).join("\n"));
    console.warn(
      `\n   init-db.ts is strictly intended for FRESH database bootstrapping.` +
        `\n   'CREATE TABLE IF NOT EXISTS' will NOT perform schema migrations or alter existing table structures.`
    );

    const allowExisting = process.env.ALLOW_EXISTING_DB_INIT === "true";
    if (!allowExisting) {
      console.error(
        `\n❌ EXECUTION BLOCKED to prevent schema drift and accidental misconfiguration.` +
          `\n   To run initialization on an existing database anyway, set ALLOW_EXISTING_DB_INIT=true.`
      );
      await sql.end();
      process.exit(1);
    }

    console.log(`ℹ️  ALLOW_EXISTING_DB_INIT=true detected. Proceeding with caution...\n`);
  }

  // 3. Read and execute baseline schema DDL
  const schemaPath = join(__dirname, "baseline-schema.sql");
  console.log(`Reading baseline schema from: ${schemaPath}`);
  const sqlContent = readFileSync(schemaPath, "utf-8");

  console.log("Executing baseline schema within an atomic transaction...");
  try {
    await sql.unsafe(sqlContent);
    console.log("✅ Baseline schema applied successfully!");
  } catch (err: any) {
    console.error("❌ Execution error in baseline schema. Issuing ROLLBACK...");
    try {
      await sql.unsafe("ROLLBACK;");
    } catch {
      // Ignore rollback failure if transaction already aborted by server
    }
    throw err;
  }

  // 4. Verify created tables in database
  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `;

  console.log(`\nVerified ${tables.length} tables in database:`);
  console.log(tables.map((t) => `  - ${t.table_name}`).join("\n"));

  await sql.end();
}

initDatabase().catch(async (err) => {
  console.error("❌ Database initialization failed:", err?.message || err);
  await sql.end();
  process.exit(1);
});
