import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl);

async function migrate() {
  console.log("Checking and adding avatar_url column to users table...");

  await sql`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS avatar_url TEXT NULL;
  `;

  const columns = await sql`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'avatar_url';
  `;

  console.log("Migration completed! Column details:", columns);
  await sql.end();
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
