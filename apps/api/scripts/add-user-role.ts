import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl);

async function runMigration() {
  console.log("=== Migration: Add role column to users table ===");

  // Check if column already exists
  const [existing] = await sql`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'role'
    LIMIT 1
  `;

  if (existing) {
    console.log("Column 'role' already exists on users table. Skipping migration.");
  } else {
    await sql.begin(async (tx) => {
      // 1. Add role column with safe default 'user'
      console.log("1. Adding 'role' column to users table (default: 'user')...");
      await tx`
        ALTER TABLE users
        ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user'
      `;

      // 2. Add CHECK constraint for valid role values
      console.log("2. Adding CHECK constraint for role values...");
      await tx`
        ALTER TABLE users
        ADD CONSTRAINT chk_users_role CHECK (role IN ('user', 'app_admin'))
      `;

      // 3. Add index on role for efficient filtering
      console.log("3. Adding index on role column...");
      await tx`
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)
      `;
    });

    console.log("Migration executed successfully!");
  }

  // Verify
  const cols = await sql`
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'users'
    ORDER BY ordinal_position
  `;
  console.log("\nVerified users columns:");
  console.table(cols);

  // Show constraints
  const constraints = await sql`
    SELECT con.conname AS constraint_name, pg_get_constraintdef(con.oid) AS definition
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    WHERE rel.relname = 'users'
    ORDER BY con.conname
  `;
  console.log("\nConstraints on users table:");
  console.table(constraints);

  await sql.end();
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
