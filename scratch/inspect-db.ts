import postgres from "../apps/api/node_modules/postgres";

const DB_URL = "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(DB_URL);

async function main() {
  const types = await sql`SELECT id, name, icon FROM master_transportation_types WHERE is_active = true`;
  console.log("Master Transportation Types:", types);

  const cats = await sql`SELECT id, name FROM master_budget_categories WHERE is_active = true`;
  console.log("Master Budget Categories:", cats);

  await sql.end();
}

main();
