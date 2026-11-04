import postgres from "../apps/api/node_modules/postgres";

const API_BASE = "http://localhost:3001";
const DB_URL = "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(DB_URL);

interface TestResult {
  category: string;
  test: string;
  status: "PASS" | "FAIL";
  details?: string;
}

const results: TestResult[] = [];

function record(category: string, test: string, pass: boolean, details?: string) {
  results.push({
    category,
    test,
    status: pass ? "PASS" : "FAIL",
    details,
  });
  const icon = pass ? "✅ PASS" : "❌ FAIL";
  console.log(`${icon} | [${category}] ${test}${details ? ` -> ${details}` : ""}`);
}

async function verifyBackendRuntime() {
  console.log("\n=======================================================");
  console.log("   PHASE 5: BACKEND RUNTIME & INVENTORY VERIFICATION  ");
  console.log("=======================================================\n");

  // 1. Healthcheck
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    record("System", "GET /health", res.status === 200 && data.status === "ok", `Status: ${res.status}, body: ${JSON.stringify(data)}`);
  } catch (err: any) {
    record("System", "GET /health", false, err.message);
  }

  // 2. DB Check
  try {
    const res = await fetch(`${API_BASE}/db-check`);
    const data = await res.json();
    const hasTables = Array.isArray(data.tables) && data.tables.length >= 13;
    record("System", "GET /db-check", res.status === 200 && data.status === "connected" && hasTables, `Tables: ${data.tables?.length || 0}`);
  } catch (err: any) {
    record("System", "GET /db-check", false, err.message);
  }

  // 3. PostgreSQL Direct Connectivity
  try {
    const [row] = await sql`SELECT current_database(), current_user, version()`;
    record("Database", "PostgreSQL Direct Query", !!row, `DB: ${row.current_database}, User: ${row.current_user}`);
  } catch (err: any) {
    record("Database", "PostgreSQL Direct Query", false, err.message);
  }

  // 4. Verify Route Endpoints in ElysiaJS
  const routeProbes = [
    { method: "GET", path: "/health", expectedStatus: [200] },
    { method: "GET", path: "/db-check", expectedStatus: [200] },
    { method: "POST", path: "/auth/login", expectedStatus: [400, 422] },
    { method: "POST", path: "/auth/register", expectedStatus: [400, 422] },
    { method: "GET", path: "/auth/me", expectedStatus: [401] },
    { method: "POST", path: "/auth/logout", expectedStatus: [200, 401] }, // Idempotent logout returns 200
    { method: "GET", path: "/users/me", expectedStatus: [401] },
    { method: "PATCH", path: "/users/me", expectedStatus: [401, 422] }, // Schema validation rejects before auth
    { method: "POST", path: "/users/me/avatar", expectedStatus: [401, 422] },
    { method: "DELETE", path: "/users/me/avatar", expectedStatus: [401] },
    { method: "PATCH", path: "/users/me/password", expectedStatus: [401, 422] },
    { method: "GET", path: "/trips", expectedStatus: [401] },
    { method: "GET", path: "/trips/summary", expectedStatus: [401] },
    { method: "POST", path: "/trips", expectedStatus: [401] },
    { method: "GET", path: "/trips/00000000-0000-0000-0000-000000000000", expectedStatus: [401] },
    { method: "PATCH", path: "/trips/00000000-0000-0000-0000-000000000000", expectedStatus: [401] },
    { method: "DELETE", path: "/trips/00000000-0000-0000-0000-000000000000", expectedStatus: [401] },
    { method: "GET", path: "/trips/00000000-0000-0000-0000-000000000000/members", expectedStatus: [401] },
    { method: "POST", path: "/trips/00000000-0000-0000-0000-000000000000/members", expectedStatus: [401] },
    { method: "GET", path: "/trips/00000000-0000-0000-0000-000000000000/itineraries", expectedStatus: [401] },
    { method: "POST", path: "/trips/00000000-0000-0000-0000-000000000000/itineraries", expectedStatus: [401] },
    { method: "GET", path: "/trips/00000000-0000-0000-0000-000000000000/transportations", expectedStatus: [401] },
    { method: "POST", path: "/trips/00000000-0000-0000-0000-000000000000/transportations", expectedStatus: [401] },
    { method: "GET", path: "/trips/00000000-0000-0000-0000-000000000000/budget-categories", expectedStatus: [401] },
    { method: "POST", path: "/trips/00000000-0000-0000-0000-000000000000/budget-categories", expectedStatus: [401] },
    { method: "GET", path: "/trips/00000000-0000-0000-0000-000000000000/budget-summary", expectedStatus: [401] },
    { method: "GET", path: "/trips/00000000-0000-0000-0000-000000000000/expenses", expectedStatus: [401] },
    { method: "POST", path: "/trips/00000000-0000-0000-0000-000000000000/expenses", expectedStatus: [401] },
    { method: "GET", path: "/trips/00000000-0000-0000-0000-000000000000/checklists", expectedStatus: [401] },
    { method: "POST", path: "/trips/00000000-0000-0000-0000-000000000000/checklists", expectedStatus: [401] },
    { method: "POST", path: "/member/auth", expectedStatus: [400, 422] },
    { method: "GET", path: "/member/trip", expectedStatus: [401] },
    { method: "GET", path: "/member/budget-summary", expectedStatus: [401] },
    { method: "GET", path: "/member/checklists", expectedStatus: [401] },
    { method: "POST", path: "/member/checklists", expectedStatus: [401] },
    { method: "GET", path: "/member/expenses", expectedStatus: [401] },
    { method: "POST", path: "/member/expenses", expectedStatus: [401] },
    { method: "POST", path: "/member/logout", expectedStatus: [200, 401] }, // Idempotent logout returns 200
    { method: "GET", path: "/master/transportation-types", expectedStatus: [401] }, // Auth required
    { method: "GET", path: "/master/budget-categories", expectedStatus: [401] }, // Auth required
    { method: "GET", path: "/admin/overview", expectedStatus: [401] },
    { method: "GET", path: "/admin/users", expectedStatus: [401] },
    { method: "GET", path: "/admin/settings", expectedStatus: [401] },
    { method: "GET", path: "/admin/trips", expectedStatus: [401] },
    { method: "GET", path: "/admin/activity-logs", expectedStatus: [401] },
    { method: "GET", path: "/admin/master/budget-categories", expectedStatus: [401] },
    { method: "GET", path: "/admin/master/transportation-types", expectedStatus: [401] },
  ];

  for (const probe of routeProbes) {
    try {
      const res = await fetch(`${API_BASE}${probe.path}`, {
        method: probe.method,
        headers: { "Content-Type": "application/json" },
      });
      const passed = probe.expectedStatus.includes(res.status);
      record("Endpoint Registration", `${probe.method} ${probe.path}`, passed, `Got ${res.status}, expected ${probe.expectedStatus.join("/")}`);
    } catch (err: any) {
      record("Endpoint Registration", `${probe.method} ${probe.path}`, false, err.message);
    }
  }

  await sql.end();

  const total = results.length;
  const passed = results.filter(r => r.status === "PASS").length;
  const failed = results.filter(r => r.status === "FAIL").length;
  console.log(`\nInventory Probing Summary: Total ${total} | Passed ${passed} | Failed ${failed}\n`);
}

verifyBackendRuntime().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
