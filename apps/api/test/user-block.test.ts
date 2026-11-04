import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import postgres from "postgres";

const API_BASE = "http://localhost:3001";
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  throw new Error("DATABASE_URL environment variable is required to run tests.");
}
const sql = postgres(DB_URL);

let apiServerProcess: any = null;

describe("Super Admin User Block & Unblock Feature Tests", () => {
  const timestamp = Date.now();

  const adminUser = {
    name: "Super Admin Tester",
    email: `admin_block_test_${timestamp}@example.com`,
    password: "AdminPassword123!",
  };

  const otherAdminUser = {
    name: "Other Super Admin",
    email: `other_admin_${timestamp}@example.com`,
    password: "OtherAdminPassword123!",
  };

  const normalUser = {
    name: "Normal Traveler Block Test",
    email: `user_block_test_${timestamp}@example.com`,
    password: "NormalPassword123!",
  };

  let adminToken = "";
  let adminUserId = "";
  let otherAdminToken = "";
  let otherAdminUserId = "";
  let normalToken = "";
  let normalUserId = "";

  let testTripId = "";

  beforeAll(async () => {
    // 1. Ensure API server is up
    try {
      const ping = await fetch(`${API_BASE}/auth/me`);
      // Server is running
    } catch {
      console.log("Starting API server for tests...");
      apiServerProcess = Bun.spawn(["bun", "run", "src/index.ts"], {
        cwd: `${import.meta.dir}/..`,
        stdout: "pipe",
        stderr: "pipe",
      });

      // Poll until server is ready (up to 15s)
      const start = Date.now();
      let ready = false;
      while (Date.now() - start < 15000) {
        try {
          const res = await fetch(`${API_BASE}/auth/me`);
          if (res.status === 401) {
            ready = true;
            break;
          }
        } catch {
          await new Promise((r) => setTimeout(r, 300));
        }
      }
      if (!ready) {
        throw new Error("Failed to start API server on port 3001 within 15 seconds.");
      }
    }

    const bcrypt = await import("bcryptjs");

    // 2. Register normal user via API
    const regRes = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalUser),
    });
    expect(regRes.status).toBe(201);
    const regData = await regRes.json();
    normalUserId = regData.user.id;

    // Login normal user
    const normalLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalUser.email, password: normalUser.password }),
    });
    expect(normalLoginRes.status).toBe(200);
    const normalLoginData = await normalLoginRes.json();
    normalToken = normalLoginData.token;

    // 3. Create Super Admin user directly in DB
    const adminHashed = bcrypt.hashSync(adminUser.password, 10);
    const [adminCreated] = await sql`
      INSERT INTO users (name, email, password, role, is_blocked, created_at, updated_at)
      VALUES (${adminUser.name}, ${adminUser.email}, ${adminHashed}, 'app_admin', false, NOW(), NOW())
      RETURNING id
    `;
    adminUserId = adminCreated.id;

    const adminLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: adminUser.email, password: adminUser.password }),
    });
    expect(adminLoginRes.status).toBe(200);
    const adminLoginData = await adminLoginRes.json();
    adminToken = adminLoginData.token;

    // 4. Create other Super Admin user in DB
    const otherAdminHashed = bcrypt.hashSync(otherAdminUser.password, 10);
    const [otherAdminCreated] = await sql`
      INSERT INTO users (name, email, password, role, is_blocked, created_at, updated_at)
      VALUES (${otherAdminUser.name}, ${otherAdminUser.email}, ${otherAdminHashed}, 'app_admin', false, NOW(), NOW())
      RETURNING id
    `;
    otherAdminUserId = otherAdminCreated.id;

    const otherLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: otherAdminUser.email, password: otherAdminUser.password }),
    });
    expect(otherLoginRes.status).toBe(200);
    const otherLoginData = await otherLoginRes.json();
    otherAdminToken = otherLoginData.token;

    // 5. Create trip & related data owned by normal user for retention testing
    const tripRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        trip_name: "Liburan Uji Blokir",
        destination: "Lombok",
        trip_type: "solo",
        start_date: "2027-06-01",
        end_date: "2027-06-07",
        description: "Data perjalanan uji coba",
      }),
    });
    expect(tripRes.status).toBe(201);
    const tripData = await tripRes.json();
    testTripId = tripData.data.id;
  });

  afterAll(async () => {
    // Cleanup test data
    if (testTripId) {
      await sql`DELETE FROM trips WHERE id = ${testTripId}`;
    }
    if (normalUserId) {
      await sql`DELETE FROM users WHERE id = ${normalUserId}`;
    }
    if (adminUserId) {
      await sql`DELETE FROM users WHERE id = ${adminUserId}`;
    }
    if (otherAdminUserId) {
      await sql`DELETE FROM users WHERE id = ${otherAdminUserId}`;
    }
    if (normalUserId) {
      await sql`DELETE FROM activity_logs WHERE entity_id = ${normalUserId}`;
    }
    if (adminUserId) {
      await sql`DELETE FROM activity_logs WHERE entity_id = ${adminUserId}`;
    }

    await sql.end();

    if (apiServerProcess) {
      apiServerProcess.kill();
    }
  });

  // ── Skenario 3: User aktif dapat login ──────────────────────────────────
  it("Skenario 3: User aktif dapat login", async () => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalUser.email, password: normalUser.password }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("success");
    expect(json.token).toBeDefined();
    // Refresh normalToken for subsequent tests
    normalToken = json.token;
  });

  // ── Skenario 7: User biasa tidak dapat memblokir pengguna lain ─────────────
  it("Skenario 7: User biasa tidak dapat memblokir pengguna lain", async () => {
    const res = await fetch(`${API_BASE}/admin/users/${otherAdminUserId}/block`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({ reason: "Unauthorized attempt" }),
    });
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.status).toBe("error");
  });

  // ── Skenario 8: Super Admin tidak dapat memblokir dirinya sendiri ─────────
  it("Skenario 8: Super Admin tidak dapat memblokir dirinya sendiri", async () => {
    const res = await fetch(`${API_BASE}/admin/users/${adminUserId}/block`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ reason: "Self block attempt" }),
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe("error");
    expect(json.message).toContain("Super Admin tidak dapat memblokir akun miliknya sendiri");
  });

  // ── Skenario 9: Super Admin tidak dapat memblokir Super Admin lainnya ────
  it("Skenario 9: Super Admin tidak dapat memblokir Super Admin lainnya", async () => {
    const res = await fetch(`${API_BASE}/admin/users/${otherAdminUserId}/block`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ reason: "Cross admin block attempt" }),
    });
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.status).toBe("error");
    expect(json.message).toContain("Super Admin tidak dapat memblokir akun Super Admin lainnya");
  });

  // ── Skenario 1: Super Admin dapat memblokir user biasa ──────────────────
  it("Skenario 1: Super Admin dapat memblokir user biasa", async () => {
    const res = await fetch(`${API_BASE}/admin/users/${normalUserId}/block`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ reason: "Pelanggaran aturan platform" }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("success");
    expect(json.message).toContain("berhasil diblokir");

    // Verify database record
    const [userRow] = await sql`
      SELECT is_blocked, blocked_at, blocked_by
      FROM users
      WHERE id = ${normalUserId}
    `;
    expect(userRow.is_blocked).toBe(true);
    expect(userRow.blocked_at).not.toBeNull();
    expect(userRow.blocked_by).toBe(adminUserId);
  });

  // ── Skenario 5: User terblokir dengan session lama ditolak di endpoint terproteksi ─
  it("Skenario 5: User terblokir dengan session lama tidak dapat mengakses endpoint terproteksi", async () => {
    // 1. /auth/me
    const meRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(meRes.status).toBe(401);

    // 2. /trips
    const tripsRes = await fetch(`${API_BASE}/trips`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(tripsRes.status).toBe(401);

    // 3. /users/me
    const profileRes = await fetch(`${API_BASE}/users/me`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(profileRes.status).toBe(401);
  });

  // ── Skenario 4: User terblokir tidak dapat login ──────────────────────────
  it("Skenario 4: User terblokir tidak dapat login", async () => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalUser.email, password: normalUser.password }),
    });
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.status).toBe("error");
    expect(json.message).toContain("diblokir oleh Administrator");
  });

  // ── Skenario 10: Data dan relasi milik user tetap utuh setelah diblokir ─
  it("Skenario 10: Data dan relasi milik user tetap utuh setelah diblokir", async () => {
    const [tripInDb] = await sql`
      SELECT id, trip_name, destination, user_id
      FROM trips
      WHERE id = ${testTripId}
    `;
    expect(tripInDb).toBeDefined();
    expect(tripInDb.trip_name).toBe("Liburan Uji Blokir");
    expect(tripInDb.destination).toBe("Lombok");
    expect(tripInDb.user_id).toBe(normalUserId);

    // Member count in trip_members
    const [memberCount] = await sql`
      SELECT COUNT(*)::int AS count
      FROM trip_members
      WHERE trip_id = ${testTripId}
    `;
    expect(memberCount.count).toBeGreaterThan(0);
  });

  // ── Skenario 2: Super Admin dapat membuka blokir user ───────────────────
  it("Skenario 2: Super Admin dapat membuka blokir user", async () => {
    const res = await fetch(`${API_BASE}/admin/users/${normalUserId}/unblock`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("success");
    expect(json.message).toContain("berhasil dibuka");

    // Verify database record
    const [userRow] = await sql`
      SELECT is_blocked, blocked_at, blocked_by
      FROM users
      WHERE id = ${normalUserId}
    `;
    expect(userRow.is_blocked).toBe(false);
    expect(userRow.blocked_at).toBeNull();
    expect(userRow.blocked_by).toBeNull();
  });

  // ── Skenario 6: User yang dibuka blokir dapat login kembali ─────────────
  it("Skenario 6: User yang dibuka blokir dapat login kembali dengan kredensial yang sama", async () => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalUser.email, password: normalUser.password }),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("success");
    expect(json.token).toBeDefined();
    expect(json.user.email).toBe(normalUser.email);

    // Verify new token works on protected endpoint
    const meRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${json.token}` },
    });
    expect(meRes.status).toBe(200);
    const meJson = await meRes.json();
    expect(meJson.user.id).toBe(normalUserId);
  });

  // ── Skenario 11: Activity log tercatat dengan benar ─────────────────────
  it("Skenario 11: Activity log tercatat dengan benar untuk blokir dan buka blokir", async () => {
    const logs = await sql`
      SELECT action, actor_id, entity_id, outcome, details
      FROM activity_logs
      WHERE entity_id = ${normalUserId}
        AND action IN ('USER_BLOCKED', 'USER_UNBLOCKED')
      ORDER BY created_at ASC
    `;

    expect(logs.length).toBe(2);

    const blockLog = logs.find((l) => l.action === "USER_BLOCKED");
    expect(blockLog).toBeDefined();
    if (!blockLog) throw new Error("Log USER_BLOCKED tidak ditemukan.");
    expect(blockLog.actor_id).toBe(adminUserId);
    expect(blockLog.outcome).toBe("success");
    const blockDetails = typeof blockLog.details === "string" ? JSON.parse(blockLog.details) : blockLog.details;
    expect(blockDetails.target_email).toBe(normalUser.email);

    const unblockLog = logs.find((l) => l.action === "USER_UNBLOCKED");
    expect(unblockLog).toBeDefined();
    if (!unblockLog) throw new Error("Log USER_UNBLOCKED tidak ditemukan.");
    expect(unblockLog.actor_id).toBe(adminUserId);
    expect(unblockLog.outcome).toBe("success");
    const unblockDetails = typeof unblockLog.details === "string" ? JSON.parse(unblockLog.details) : unblockLog.details;
    expect(unblockDetails.target_email).toBe(normalUser.email);
  });

  // ── Skenario 12: Fitur manajemen pengguna lainnya tetap berjalan normal ──
  it("Skenario 12: Fitur manajemen pengguna lainnya tetap berjalan normal", async () => {
    // 1. List all users with pagination
    const listRes = await fetch(`${API_BASE}/admin/users?page=1&limit=5`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(listData.status).toBe("success");
    expect(Array.isArray(listData.data)).toBe(true);
    expect(listData.pagination).toBeDefined();
    expect(listData.pagination.page).toBe(1);

    // Check that each user object contains block fields
    const userSample = listData.data[0];
    expect(userSample.is_blocked).toBeDefined();

    // 2. Filter by role
    const filterRoleRes = await fetch(`${API_BASE}/admin/users?role=app_admin`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(filterRoleRes.status).toBe(200);
    const filterRoleData = await filterRoleRes.json();
    expect(filterRoleData.data.every((u: any) => u.role === "app_admin")).toBe(true);

    // 3. Filter by status=active
    const filterStatusRes = await fetch(`${API_BASE}/admin/users?status=active`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(filterStatusRes.status).toBe(200);
    const filterStatusData = await filterStatusRes.json();
    expect(filterStatusData.data.every((u: any) => u.is_blocked === false)).toBe(true);

    // 4. Search filter
    const searchRes = await fetch(`${API_BASE}/admin/users?search=${encodeURIComponent(normalUser.email)}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(searchRes.status).toBe(200);
    const searchData = await searchRes.json();
    expect(searchData.data.length).toBeGreaterThan(0);
    expect(searchData.data[0].email).toBe(normalUser.email);
  });
});
