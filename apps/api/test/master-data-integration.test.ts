import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import postgres from "postgres";

const API_BASE = "http://localhost:3001";
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  throw new Error("DATABASE_URL environment variable is required to run tests.");
}
const sql = postgres(DB_URL);

describe("Configurable Master Data Integration Tests", () => {
  const timestamp = Date.now();
  const adminUser = {
    name: "Master Admin Test",
    email: `master_admin_${timestamp}@example.com`,
    password: "AdminPassword123!",
  };

  const normalUser = {
    name: "Master Normal User",
    email: `master_user_${timestamp}@example.com`,
    password: "UserPassword123!",
  };

  let adminToken = "";
  let adminUserId = "";
  let normalToken = "";
  let normalUserId = "";

  let testTripId = "";
  let createdMasterTransId: number = 0;
  let createdMasterBudgetId: number = 0;
  let unusedMasterTransId: number = 0;
  let createdTransId = "";
  let createdBudgetCatId = "";
  let createdExpenseId = "";

  beforeAll(async () => {
    // 1. Register & login normal user
    const regRes = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalUser),
    });
    expect(regRes.status).toBe(201);

    const loginRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalUser.email, password: normalUser.password }),
    });
    const loginData = await loginRes.json();
    normalToken = loginData.token;
    normalUserId = loginData.user.id;

    // 2. Create admin user directly via DB & login
    const bcrypt = await import("bcryptjs");
    const hashed = bcrypt.hashSync(adminUser.password, 10);
    const [adminRow] = await sql`
      INSERT INTO users (name, email, password, role, created_at, updated_at)
      VALUES (${adminUser.name}, ${adminUser.email}, ${hashed}, 'app_admin', NOW(), NOW())
      RETURNING id
    `;
    adminUserId = adminRow.id;

    const adminLoginRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: adminUser.email, password: adminUser.password }),
    });
    const adminLoginData = await adminLoginRes.json();
    adminToken = adminLoginData.token;

    // 3. Create a trip for normal user
    const tripRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        trip_name: `Trip Master Test ${timestamp}`,
        destination: "Lombok",
        trip_type: "solo",
        start_date: "2026-12-01",
        end_date: "2026-12-05",
      }),
    });
    expect(tripRes.status).toBe(201);
    const tripData = await tripRes.json();
    testTripId = tripData.data.id;
  });

  afterAll(async () => {
    // Cleanup trip & user records
    if (testTripId) {
      await sql`DELETE FROM expenses WHERE trip_id = ${testTripId}`;
      await sql`DELETE FROM budget_categories WHERE trip_id = ${testTripId}`;
      await sql`DELETE FROM transportations WHERE trip_id = ${testTripId}`;
      await sql`DELETE FROM trip_members WHERE trip_id = ${testTripId}`;
      await sql`DELETE FROM trips WHERE id = ${testTripId}`;
    }

    if (createdMasterTransId) {
      await sql`DELETE FROM transportations WHERE master_transportation_type_id = ${createdMasterTransId}`;
      await sql`DELETE FROM master_transportation_types WHERE id = ${createdMasterTransId}`;
    }
    if (unusedMasterTransId) {
      await sql`DELETE FROM master_transportation_types WHERE id = ${unusedMasterTransId}`;
    }
    if (createdMasterBudgetId) {
      await sql`DELETE FROM budget_categories WHERE master_budget_category_id = ${createdMasterBudgetId}`;
      await sql`DELETE FROM master_budget_categories WHERE id = ${createdMasterBudgetId}`;
    }

    if (normalUserId) {
      await sql`DELETE FROM users WHERE id = ${normalUserId}`;
    }
    if (adminUserId) {
      await sql`DELETE FROM users WHERE id = ${adminUserId}`;
    }
    await sql.end();
  });

  // ── 1. Master Data CRUD & Authorization ────────────────────────────────────

  it("1.1 Non-admin cannot manage master data", async () => {
    const res = await fetch(`${API_BASE}/admin/master/transportation-types`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(res.status).toBe(403);
  });

  it("1.2 Super Admin can create master records with integer IDs", async () => {
    // Create new master transportation type
    const resTrans = await fetch(`${API_BASE}/admin/master/transportation-types`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: `Helikopter ${timestamp}`,
        icon: "Plane",
        sort_order: 10,
        is_active: true,
      }),
    });
    expect(resTrans.status).toBe(201);
    const dataTrans = await resTrans.json();
    expect(dataTrans.status).toBe("success");
    expect(typeof dataTrans.data.id).toBe("number");
    expect(dataTrans.data.id).toBeGreaterThan(0);
    createdMasterTransId = dataTrans.data.id;

    // Create unused master transportation type (for delete test)
    const resUnused = await fetch(`${API_BASE}/admin/master/transportation-types`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: `Hovercraft ${timestamp}`,
        icon: "Ship",
        sort_order: 11,
        is_active: true,
      }),
    });
    expect(resUnused.status).toBe(201);
    const dataUnused = await resUnused.json();
    unusedMasterTransId = dataUnused.data.id;

    // Create new master budget category
    const resBudget = await fetch(`${API_BASE}/admin/master/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: `Asuransi Perjalanan ${timestamp}`,
        description: "Asuransi keselamatan liburan",
        sort_order: 8,
        is_active: true,
      }),
    });
    expect(resBudget.status).toBe(201);
    const dataBudget = await resBudget.json();
    expect(dataBudget.status).toBe("success");
    expect(typeof dataBudget.data.id).toBe("number");
    expect(dataBudget.data.id).toBeGreaterThan(0);
    createdMasterBudgetId = dataBudget.data.id;
  });

  it("1.3 Reject duplicate master names", async () => {
    const resDup = await fetch(`${API_BASE}/admin/master/transportation-types`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: `Helikopter ${timestamp}`, // duplicate
      }),
    });
    expect([400, 409]).toContain(resDup.status);
    const dataDup = await resDup.json();
    expect(dataDup.message).toContain("sudah ada");
  });

  it("1.4 Super Admin can update and rename a master record", async () => {
    const updatedName = `Helikopter Mewah ${timestamp}`;
    const resUpdate = await fetch(`${API_BASE}/admin/master/transportation-types/${createdMasterTransId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: updatedName,
        icon: "Plane",
        sort_order: 10,
        is_active: true,
      }),
    });
    expect(resUpdate.status).toBe(200);
    const dataUpdate = await resUpdate.json();
    expect(dataUpdate.data.name).toBe(updatedName);
  });

  it("1.5 Public/authenticated user can fetch active master data", async () => {
    const res = await fetch(`${API_BASE}/master/transportation-types`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.data)).toBe(true);
    expect(data.data.some((m: any) => m.id === createdMasterTransId)).toBe(true);
  });

  // ── 2. Transportation Integration ──────────────────────────────────────────

  it("2.1 Reject creating transportation with invalid master ID", async () => {
    const res = await fetch(`${API_BASE}/trips/${testTripId}/transportations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        master_transportation_type_id: 999999, // invalid
        provider: "Ghost Flight",
      }),
    });
    expect(res.status).toBe(400);
  });

  it("2.2 Create transportation with valid master ID", async () => {
    const res = await fetch(`${API_BASE}/trips/${testTripId}/transportations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        master_transportation_type_id: createdMasterTransId,
        provider: "Sky VIP Chopper",
        departure: "Jakarta Heliport",
        destination: "Lombok Resort",
      }),
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.status).toBe("success");
    expect(data.data.master_transportation_type_id).toBe(createdMasterTransId);
    expect(data.data.type).toBe(`Helikopter Mewah ${timestamp}`);
    createdTransId = data.data.id;
  });

  it("2.3 Renaming master updates displayed transportation name via JOIN", async () => {
    const renamed = `Helikopter Eksekutif ${timestamp}`;
    await fetch(`${API_BASE}/admin/master/transportation-types/${createdMasterTransId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: renamed,
        icon: "Plane",
        sort_order: 10,
        is_active: true,
      }),
    });

    const res = await fetch(`${API_BASE}/trips/${testTripId}/transportations`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    const item = data.data.find((t: any) => t.id === createdTransId);
    expect(item).toBeDefined();
    expect(item.type).toBe(renamed);
  });

  // ── 3. Budget Integration ──────────────────────────────────────────────────

  it("3.1 Reject creating budget category with invalid master ID", async () => {
    const res = await fetch(`${API_BASE}/trips/${testTripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        master_budget_category_id: 888888, // invalid
        allocated_amount: 500000,
      }),
    });
    expect(res.status).toBe(400);
  });

  it("3.2 Create budget category with valid master ID", async () => {
    const res = await fetch(`${API_BASE}/trips/${testTripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        master_budget_category_id: createdMasterBudgetId,
        allocated_amount: 350000,
        notes: "Paket asuransi perjalanan",
      }),
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.status).toBe("success");
    expect(data.data.master_budget_category_id).toBe(createdMasterBudgetId);
    expect(data.data.name).toBe(`Asuransi Perjalanan ${timestamp}`);
    createdBudgetCatId = data.data.id;
  });

  it("3.3 Reject duplicate budget category in same trip", async () => {
    const res = await fetch(`${API_BASE}/trips/${testTripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        master_budget_category_id: createdMasterBudgetId, // duplicate in this trip
        allocated_amount: 200000,
      }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.message).toContain("sudah ada");
  });

  it("3.4 Renaming master updates displayed budget category name via JOIN", async () => {
    const renamed = `Asuransi Perjalanan & Medis ${timestamp}`;
    await fetch(`${API_BASE}/admin/master/budget-categories/${createdMasterBudgetId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: renamed,
        sort_order: 8,
        is_active: true,
      }),
    });

    const res = await fetch(`${API_BASE}/trips/${testTripId}/budget-categories`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    const item = data.data.find((c: any) => c.id === createdBudgetCatId);
    expect(item).toBeDefined();
    expect(item.name).toBe(renamed);
  });

  it("3.5 Expenses continue referencing trip budget category UUID", async () => {
    const res = await fetch(`${API_BASE}/trips/${testTripId}/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        description: "Polis Asuransi ACA",
        budget_category_id: createdBudgetCatId,
        amount: 350000,
        expense_date: "2026-12-01",
      }),
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.data.budget_category_id).toBe(createdBudgetCatId);
    createdExpenseId = data.data.id;
  });

  // ── 4. Safe Deactivation vs Permanent Delete ───────────────────────────────

  it("4.1 Permanent delete unused master record", async () => {
    const res = await fetch(`${API_BASE}/admin/master/transportation-types/${unusedMasterTransId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.action).toBe("deleted");

    // Verify it is completely removed from DB
    const check = await sql`SELECT * FROM master_transportation_types WHERE id = ${unusedMasterTransId}`;
    expect(check.length).toBe(0);
    unusedMasterTransId = 0; // successfully deleted
  });

  it("4.2 Safe deactivation of referenced master record", async () => {
    const res = await fetch(`${API_BASE}/admin/master/transportation-types/${createdMasterTransId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.action).toBe("deactivated");

    // Verify it is still in DB, but is_active = false
    const [row] = await sql`SELECT is_active FROM master_transportation_types WHERE id = ${createdMasterTransId}`;
    expect(row.is_active).toBe(false);
  });

  it("4.3 Inactive master record cannot be used for NEW records", async () => {
    const res = await fetch(`${API_BASE}/trips/${testTripId}/transportations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        master_transportation_type_id: createdMasterTransId, // now inactive!
        provider: "Another Chopper",
      }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.message.toLowerCase()).toContain("nonaktif");
  });

  it("4.4 Existing records referencing inactive master remain readable and editable", async () => {
    // Read existing record
    const getRes = await fetch(`${API_BASE}/trips/${testTripId}/transportations`, {
      headers: { Authorization: `Bearer ${normalToken}` },
    });
    expect(getRes.status).toBe(200);
    const getData = await getRes.json();
    const item = getData.data.find((t: any) => t.id === createdTransId);
    expect(item).toBeDefined();
    expect(item.master_type_is_active).toBe(false);

    // Edit without changing master ID (keeping current inactive type)
    const patchRes = await fetch(`${API_BASE}/trips/${testTripId}/transportations/${createdTransId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${normalToken}`,
      },
      body: JSON.stringify({
        master_transportation_type_id: createdMasterTransId, // unchanged
        provider: "Sky VIP Chopper Updated",
      }),
    });
    expect(patchRes.status).toBe(200);
    const patchData = await patchRes.json();
    expect(patchData.data.provider).toBe("Sky VIP Chopper Updated");
  });

  // ── 5. Database Schema & Foreign Key Constraints ───────────────────────────

  it("5.1 Master tables have INTEGER IDENTITY primary keys", async () => {
    const [transCol] = await sql`
      SELECT data_type, is_identity
      FROM information_schema.columns
      WHERE table_name = 'master_transportation_types' AND column_name = 'id'
    `;
    expect(transCol.data_type).toBe("integer");
    expect(transCol.is_identity).toBe("YES");

    const [budgetCol] = await sql`
      SELECT data_type, is_identity
      FROM information_schema.columns
      WHERE table_name = 'master_budget_categories' AND column_name = 'id'
    `;
    expect(budgetCol.data_type).toBe("integer");
    expect(budgetCol.is_identity).toBe("YES");
  });

  it("5.2 Foreign key ON DELETE RESTRICT blocks accidental hard deletion in SQL", async () => {
    let errorThrown = false;
    try {
      await sql`DELETE FROM master_transportation_types WHERE id = ${createdMasterTransId}`;
    } catch (err: any) {
      errorThrown = true;
      expect(err.message).toContain("violates foreign key constraint");
    }
    expect(errorThrown).toBe(true);
  });
});
