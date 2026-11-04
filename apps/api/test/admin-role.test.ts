import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import postgres from "postgres";

const API_BASE = "http://localhost:3001";
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  throw new Error("DATABASE_URL environment variable is required to run tests.");
}
const sql = postgres(DB_URL);

describe("Application Admin & Role Security API Tests", () => {
  const timestamp = Date.now();
  const normalUser = {
    name: "Regular Traveler",
    email: `normal_user_${timestamp}@example.com`,
    password: "Password123!",
  };

  const adminUser = {
    name: "Admin App System",
    email: `admin_system_${timestamp}@example.com`,
    password: "AdminPassword123!",
  };

  let normalToken = "";
  let normalUserId = "";
  let adminToken = "";
  let adminUserId = "";

  beforeAll(async () => {
    // 1. Register normal user
    const regRes = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalUser),
    });
    expect(regRes.status).toBe(201);
    const regData = await regRes.json();
    expect(regData.user.role).toBe("user");

    // Login normal user
    const loginRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalUser.email, password: normalUser.password }),
    });
    expect(loginRes.status).toBe(200);
    const loginData = await loginRes.json();
    expect(loginData.user.role).toBe("user");
    normalToken = loginData.token;
    normalUserId = loginData.user.id;

    // 2. Create admin user directly via DB (simulating seed)
    const bcrypt = await import("bcryptjs");
    const hashed = bcrypt.hashSync(adminUser.password, 10);
    const [createdAdmin] = await sql`
      INSERT INTO users (name, email, password, role, created_at, updated_at)
      VALUES (${adminUser.name}, ${adminUser.email}, ${hashed}, 'app_admin', NOW(), NOW())
      RETURNING id, role
    `;
    adminUserId = createdAdmin.id;

    // Login admin user
    const adminLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: adminUser.email, password: adminUser.password }),
    });
    expect(adminLoginRes.status).toBe(200);
    const adminLoginData = await adminLoginRes.json();
    expect(adminLoginData.user.role).toBe("app_admin");
    adminToken = adminLoginData.token;
  });

  afterAll(async () => {
    // Cleanup created test users
    if (normalUserId) {
      await sql`DELETE FROM users WHERE id = ${normalUserId}`;
    }
    if (adminUserId) {
      await sql`DELETE FROM users WHERE id = ${adminUserId}`;
    }
    await sql.end();
  });

  // ── Role Security & Registration ─────────────────────────────────────────

  it("1. Public registration always creates a 'user' role and ignores submitted role", async () => {
    const maliciousPayload = {
      name: "Hacker User",
      email: `malicious_${timestamp}@example.com`,
      password: "Password123!",
      role: "app_admin", // Attempt privilege escalation
    };

    const res = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(maliciousPayload),
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.user.role).toBe("user"); // Must remain user

    // Verify in database
    const [dbUser] = await sql`SELECT role FROM users WHERE id = ${data.user.id}`;
    expect(dbUser.role).toBe("user");

    // Cleanup
    await sql`DELETE FROM users WHERE id = ${data.user.id}`;
  });

  it("2. /auth/me returns the user's actual role", async () => {
    // Normal user
    const userMeRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(userMeRes.status).toBe(200);
    const userMeData = await userMeRes.json();
    expect(userMeData.user.role).toBe("user");

    // Admin user
    const adminMeRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(adminMeRes.status).toBe(200);
    const adminMeData = await adminMeRes.json();
    expect(adminMeData.user.role).toBe("app_admin");
  });

  // ── Route Authorization & Access Control ─────────────────────────────────

  it("3. Unauthenticated requests to /admin/* are rejected with 401", async () => {
    const endpoints = [
      "/admin/overview",
      "/admin/users",
      "/admin/master/budget-categories",
      "/admin/master/transportation-types",
      "/admin/settings",
      "/admin/trips",
      "/admin/activity-logs",
    ];

    for (const ep of endpoints) {
      const res = await fetch(`${API_BASE}${ep}`);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.status).toBe("error");
    }
  });

  it("4. Normal user requests to /admin/* are rejected with 403 Forbidden", async () => {
    const endpoints = [
      "/admin/overview",
      "/admin/users",
      "/admin/master/budget-categories",
      "/admin/master/transportation-types",
      "/admin/settings",
      "/admin/trips",
      "/admin/activity-logs",
    ];

    for (const ep of endpoints) {
      const res = await fetch(`${API_BASE}${ep}`, {
        headers: { Authorization: `Bearer ${normalToken}` },
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.status).toBe("error");
    }
  });

  // ── Application Admin Features ───────────────────────────────────────────

  it("5. Admin can access /admin/overview and receives metrics & recent data", async () => {
    const res = await fetch(`${API_BASE}/admin/overview`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("success");
    expect(body.data.metrics).toBeDefined();
    expect(typeof body.data.metrics.totalUsers).toBe("number");
    expect(typeof body.data.metrics.totalTrips).toBe("number");
    expect(Array.isArray(body.data.recentUsers)).toBe(true);
    expect(Array.isArray(body.data.recentTrips)).toBe(true);
  });

  it("6. Admin can access /admin/users and does not receive sensitive password data", async () => {
    const res = await fetch(`${API_BASE}/admin/users?limit=10`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("success");
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.pagination).toBeDefined();

    for (const u of body.data) {
      expect(u.password).toBeUndefined(); // Sensitive data omitted
      expect(u.id).toBeDefined();
      expect(u.name).toBeDefined();
      expect(u.email).toBeDefined();
      expect(u.role).toBeDefined();
      expect(typeof u.trips_count).toBe("number");
    }
  });

  // ── Data Master CRUD & Safe Deactivation ─────────────────────────────────

  it("7. Admin can manage master budget categories with safe deactivation", async () => {
    const testCatName = `Test Kategori ${timestamp}`;

    // 1. Create master category
    const createRes = await fetch(`${API_BASE}/admin/master/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: testCatName,
        description: "Deskripsi kategori test",
        sort_order: 99,
      }),
    });
    expect(createRes.status).toBe(201);
    const createdData = await createRes.json();
    const catId = createdData.data.id;
    expect(createdData.data.name).toBe(testCatName);

    // 2. Normal user cannot update master category
    const unauthorizedUpdate = await fetch(`${API_BASE}/admin/master/budget-categories/${catId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({ name: "Updated by user" }),
    });
    expect(unauthorizedUpdate.status).toBe(403);

    // 3. Admin updates master category
    const updateRes = await fetch(`${API_BASE}/admin/master/budget-categories/${catId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ description: "Deskripsi terupdate", sort_order: 100 }),
    });
    expect(updateRes.status).toBe(200);
    const updatedBody = await updateRes.json();
    expect(updatedBody.data.description).toBe("Deskripsi terupdate");

    // 4. Delete unused master category permanently
    const deleteRes = await fetch(`${API_BASE}/admin/master/budget-categories/${catId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(deleteRes.status).toBe(200);
    const deleteBody = await deleteRes.json();
    expect(deleteBody.action).toBe("deleted");
  });

  it("8. Admin can manage master transportation types", async () => {
    const testTypeName = `Transport ${timestamp}`;

    // 1. Create
    const createRes = await fetch(`${API_BASE}/admin/master/transportation-types`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: testTypeName, icon: "Plane", sort_order: 10 }),
    });
    expect(createRes.status).toBe(201);
    const createdData = await createRes.json();
    const typeId = createdData.data.id;

    // 2. Update
    const updateRes = await fetch(`${API_BASE}/admin/master/transportation-types/${typeId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ icon: "Ship", sort_order: 15 }),
    });
    expect(updateRes.status).toBe(200);

    // 3. Delete
    const deleteRes = await fetch(`${API_BASE}/admin/master/transportation-types/${typeId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(deleteRes.status).toBe(200);
  });

  // ── Monitoring Trip (Read-only) ──────────────────────────────────────────

  it("9. Admin can view trips list and trip detail (read-only monitoring)", async () => {
    // Normal user creates a trip
    const tripPayload = {
      tripName: `Admin Monitoring Trip ${timestamp}`,
      destination: "Bali",
      tripType: "solo",
      startDate: "2026-11-01",
      endDate: "2026-11-05",
    };

    const createTripRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify(tripPayload),
    });
    expect(createTripRes.status).toBe(201);
    const tripData = await createTripRes.json();
    const tripId = tripData.data.id;

    // Admin lists trips
    const listRes = await fetch(`${API_BASE}/admin/trips`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(Array.isArray(listBody.data)).toBe(true);
    expect(listBody.data.some((t: any) => t.id === tripId)).toBe(true);

    // Admin views trip detail
    const detailRes = await fetch(`${API_BASE}/admin/trips/${tripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(detailRes.status).toBe(200);
    const detailBody = await detailRes.json();
    expect(detailBody.data.id).toBe(tripId);
    expect(detailBody.data.owner_name).toBe(normalUser.name);
    expect(Array.isArray(detailBody.data.members)).toBe(true);

    // Verify trips under /admin do NOT have write operations
    const patchRes = await fetch(`${API_BASE}/admin/trips/${tripId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ tripName: "Hacked" }),
    });
    // Should return 404 or 405 (method not allowed / route not found)
    expect(patchRes.status >= 400).toBe(true);

    // Cleanup trip
    await fetch(`${API_BASE}/trips/${tripId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${normalToken}` },
    });
  });

  // ── Log Aktivitas ────────────────────────────────────────────────────────

  it("10. Admin can view activity logs", async () => {
    const res = await fetch(`${API_BASE}/admin/activity-logs?limit=10`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("success");
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.pagination).toBeDefined();
  });
});
