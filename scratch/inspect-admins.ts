import postgres from "../apps/api/node_modules/postgres";

const DB_URL = "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(DB_URL);

async function main() {
  const admins = await sql`SELECT id, email, name, role FROM users WHERE role = 'app_admin'`;
  console.log("App Admins in DB:", admins);
  await sql.end();
}

main().catch(err => {
  console.error("Error inspecting admins:", err);
  process.exit(1);
});

