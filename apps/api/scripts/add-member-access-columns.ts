import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl);

async function runMigration() {
  console.log("=== Running Migration: Trip Members, Checklists & Expenses Personal Access ===");

  await sql.begin(async (tx) => {
    // 1. Alter trip_members to support guest members without user_id
    console.log("1. Modifying trip_members table...");
    await tx`
      ALTER TABLE trip_members
      ALTER COLUMN user_id DROP NOT NULL;
    `;

    await tx`
      ALTER TABLE trip_members
      ADD COLUMN IF NOT EXISTS name VARCHAR(100);
    `;

    // Backfill name from users for existing rows
    await tx`
      UPDATE trip_members tm
      SET name = COALESCE(u.name, 'Admin')
      FROM users u
      WHERE tm.user_id = u.id AND tm.name IS NULL;
    `;

    await tx`
      ALTER TABLE trip_members
      ADD COLUMN IF NOT EXISTS member_code VARCHAR(50);
    `;

    await tx`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_trip_members_member_code
      ON trip_members(member_code)
      WHERE member_code IS NOT NULL;
    `;

    await tx`
      ALTER TABLE trip_members
      ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'active';
    `;

    await tx`
      ALTER TABLE trip_members
      ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    `;

    await tx`
      ALTER TABLE trip_members
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    `;

    // 2. Alter checklists to support member_id (null for admin reference, uuid for member personal)
    console.log("2. Modifying checklists table...");
    await tx`
      ALTER TABLE checklists
      ADD COLUMN IF NOT EXISTS member_id UUID NULL REFERENCES trip_members(id) ON DELETE CASCADE;
    `;

    await tx`
      CREATE INDEX IF NOT EXISTS idx_checklists_member_id
      ON checklists(member_id);
    `;

    // 3. Alter expenses to support member_id (null for admin/trip expense, uuid for member personal)
    console.log("3. Modifying expenses table...");
    await tx`
      ALTER TABLE expenses
      ADD COLUMN IF NOT EXISTS member_id UUID NULL REFERENCES trip_members(id) ON DELETE CASCADE;
    `;

    await tx`
      CREATE INDEX IF NOT EXISTS idx_expenses_member_id
      ON expenses(member_id);
    `;
  });

  console.log("Migration executed successfully!");

  // Verify columns
  const tmCols = await sql`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'trip_members'
    ORDER BY ordinal_position;
  `;
  console.log("\nVerified trip_members columns:");
  console.table(tmCols);

  const chkCols = await sql`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'checklists'
    ORDER BY ordinal_position;
  `;
  console.log("\nVerified checklists columns:");
  console.table(chkCols);

  const expCols = await sql`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'expenses'
    ORDER BY ordinal_position;
  `;
  console.log("\nVerified expenses columns:");
  console.table(expCols);

  await sql.end();
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
