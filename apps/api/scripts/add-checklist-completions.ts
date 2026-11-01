import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl);

async function runMigration() {
  console.log("=== Running Migration: Add checklist_completions Table ===");

  // 1. Verify before count
  const [beforeCount] = await sql`SELECT COUNT(*)::int AS count FROM checklists;`;
  console.log(`Initial checklists row count: ${beforeCount.count}`);

  await sql.begin(async (tx) => {
    // 2. Create checklist_completions table
    console.log("Creating table checklist_completions...");
    await tx`
      CREATE TABLE IF NOT EXISTS checklist_completions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        checklist_id UUID NOT NULL REFERENCES checklists(id) ON DELETE CASCADE,
        member_id UUID NOT NULL REFERENCES trip_members(id) ON DELETE CASCADE,
        is_completed BOOLEAN NOT NULL DEFAULT true,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        CONSTRAINT uq_checklist_member UNIQUE (checklist_id, member_id)
      );
    `;

    // 3. Create indexes for performance
    console.log("Creating indexes on checklist_completions...");
    await tx`
      CREATE INDEX IF NOT EXISTS idx_checklist_completions_member
      ON checklist_completions(member_id);
    `;

    await tx`
      CREATE INDEX IF NOT EXISTS idx_checklist_completions_checklist
      ON checklist_completions(checklist_id);
    `;
  });

  // 4. Verify after count to ensure zero data loss
  const [afterCount] = await sql`SELECT COUNT(*)::int AS count FROM checklists;`;
  console.log(`Post-migration checklists row count: ${afterCount.count}`);
  if (beforeCount.count !== afterCount.count) {
    throw new Error(`Data loss detected! Before: ${beforeCount.count}, After: ${afterCount.count}`);
  }

  // 5. Inspect created columns
  const cols = await sql`
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'checklist_completions'
    ORDER BY ordinal_position;
  `;
  console.log("\nVerified checklist_completions schema:");
  console.table(cols);

  // 6. Inspect constraints
  const constraints = await sql`
    SELECT tc.constraint_name, tc.constraint_type
    FROM information_schema.table_constraints tc
    WHERE tc.table_name = 'checklist_completions';
  `;
  console.log("\nVerified checklist_completions constraints:");
  console.table(constraints);

  console.log("\nMigration completed successfully!");
  await sql.end();
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
