import postgres from "../apps/api/node_modules/postgres";

const DB_URL = "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(DB_URL);

async function testWithAdmin() {
  const bcrypt = await import("../apps/api/node_modules/bcryptjs");
  const email = `admin_debug_${Date.now()}@test.dev`;
  const pass = "TestPass123!";
  const hashed = bcrypt.hashSync(pass, 10);

  const [admin] = await sql`
    INSERT INTO users (name, email, password, role, created_at, updated_at)
    VALUES ('Admin Debug', ${email}, ${hashed}, 'app_admin', NOW(), NOW())
    RETURNING id
  `;

  const loginRes = await fetch("http://localhost:3001/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: pass }),
  });
  const loginData = await loginRes.json();
  const token = loginData.token;

  const [trip] = await sql`SELECT id FROM trips ORDER BY created_at DESC LIMIT 1`;
  console.log("Trip ID to test:", trip.id);

  const directRes = await fetch(`http://localhost:3001/admin/trips/${trip.id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  console.log("Direct status:", directRes.status);
  const directData = await directRes.json();
  console.log("Direct data:", directData);

  const webRes = await fetch(`http://localhost:3000/api/admin/trips/${trip.id}`, {
    headers: { Cookie: `holidayku_session=${token}` },
  });
  console.log("Web proxy status:", webRes.status);
  const webData = await webRes.json();
  console.log("Web data:", webData);

  // cleanup
  await sql`DELETE FROM users WHERE id = ${admin.id}`;
  await sql.end();
}

testWithAdmin();
