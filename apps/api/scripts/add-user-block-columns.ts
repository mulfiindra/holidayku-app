import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl);

async function runMigration() {
  console.log("=== Migration: Add block status columns to users table ===");

  await sql.begin(async (tx) => {
    // 1. Add is_blocked column (default: false)
    console.log("1. Adding 'is_blocked' column...");
    await tx`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE
    `;

    // 2. Add blocked_at column (timestamptz, nullable)
    console.log("2. Adding 'blocked_at' column...");
    await tx`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMP WITH TIME ZONE NULL
    `;

    // 3. Add blocked_by column (uuid, references users(id))
    console.log("3. Adding 'blocked_by' column...");
    await tx`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS blocked_by UUID NULL REFERENCES users(id) ON DELETE SET NULL
    `;

    // 4. Add index on is_blocked for fast query filtering
    console.log("4. Creating index on is_blocked...");
    await tx`
      CREATE INDEX IF NOT EXISTS idx_users_is_blocked ON users(is_blocked)
    `;

    // 5. Add index on blocked_by
    console.log("5. Creating index on blocked_by...");
    await tx`
      CREATE INDEX IF NOT EXISTS idx_users_blocked_by ON users(blocked_by)
    `;
  });

  console.log("Migration executed successfully!\n");

  // Verify users table columns
  const cols = await sql`
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'users'
    ORDER BY ordinal_position
  `;
  console.log("Verified users columns:");
  console.table(cols);

  await sql.end();
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});

