import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import postgres from "postgres";

const API_BASE = "http://localhost:3001";
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  throw new Error("DATABASE_URL environment variable is required to run tests.");
}
const sql = postgres(DB_URL);

describe("Budget Concept Simplification & Admin As Trip Participant Tests", () => {
  const timestamp = Date.now();
  const adminUser = {
    name: "Ujang Admin",
    email: `ujang_admin_${timestamp}@example.com`,
    password: "Password123!",
  };

  let adminToken = "";
  let adminUserId = "";
  let groupTripId = "";
  let groupTripCode = "";

  let soloTripId = "";
  let soloTripCode = "";
  let adminMemberCode = "";

  // Members
  let budiMemberId = "";
  let budiMemberCode = "";
  let budiSessionToken = "";

  let sitiMemberId = "";
  let sitiMemberCode = "";
  let sitiSessionToken = "";

  // Categories
  let tiketCatId = "";
  let hotelCatId = "";
  let kulinerCatId = "";

  // Expenses
  let budiExpenseId = "";
  let sitiExpenseId = "";
  let adminExpenseId = "";

  beforeAll(async () => {
    // 1. Register & Login Admin
    const regRes = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adminUser),
    });
    expect(regRes.status).toBe(201);

    const loginRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: adminUser.email, password: adminUser.password }),
    });
    const loginData = await loginRes.json();
    adminToken = loginData.token;
    adminUserId = loginData.user.id;
  });

  afterAll(async () => {
    if (groupTripId) {
      await sql`DELETE FROM trips WHERE id = ${groupTripId}`;
    }
    if (soloTripId) {
      await sql`DELETE FROM trips WHERE id = ${soloTripId}`;
    }
    if (adminUserId) {
      await sql`DELETE FROM users WHERE id = ${adminUserId}`;
    }
    await sql.end();
  });

  // ── KEANGGOTAAN TRIP TESTS ───────────────────────────────────────────────

  it("1. Admin otomatis menjadi peserta ketika membuat Solo Trip", async () => {
    const res = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trip_name: `Solo Trip ${timestamp}`,
        destination: "Lombok",
        trip_type: "solo",
        start_date: "2026-11-10",
        end_date: "2026-11-15",
      }),
    });
    expect(res.status).toBe(201);
    const json = await res.json();
    soloTripId = json.data.id;
    soloTripCode = json.data.trip_code;

    // Check members list returned
    expect(json.data.members).toBeDefined();
    expect(json.data.members.length).toBe(1);
    expect(json.data.members[0].role).toBe("admin");
    expect(json.data.members[0].name).toBe(adminUser.name);
    expect(json.data.members[0].member_code).toMatch(/^MEM-[A-Z0-9]{6}$/);
  });

  it("2. Solo Trip memiliki satu peserta", async () => {
    const detailRes = await fetch(`${API_BASE}/trips/${soloTripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(detailRes.status).toBe(200);
    const detailJson = await detailRes.json();
    expect(detailJson.data.members.length).toBe(1);
    expect(detailJson.data.members[0].user_id).toBe(adminUserId);

    const memberListRes = await fetch(`${API_BASE}/trips/${soloTripId}/members`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(memberListRes.status).toBe(200);
    const memberListJson = await memberListRes.json();
    expect(memberListJson.count).toBe(1);
  });

  it("3. Admin otomatis menjadi peserta pertama ketika membuat Group Trip", async () => {
    const res = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trip_name: `Group Trip ${timestamp}`,
        destination: "Yogyakarta",
        trip_type: "group",
        start_date: "2026-12-01",
        end_date: "2026-12-05",
        members: ["Budi", "Siti"],
      }),
    });
    expect(res.status).toBe(201);
    const json = await res.json();
    groupTripId = json.data.id;
    groupTripCode = json.data.trip_code;

    expect(json.data.members.length).toBe(3);
    expect(json.data.members[0].role).toBe("admin");
    expect(json.data.members[0].name).toBe(adminUser.name);
    expect(json.data.members[0].member_code).toMatch(/^MEM-[A-Z0-9]{6}$/);
    adminMemberCode = json.data.members[0].member_code;

    // Save member details for subsequent tests
    const budi = json.data.members.find((m: any) => m.name === "Budi");
    const siti = json.data.members.find((m: any) => m.name === "Siti");
    budiMemberId = budi.id;
    budiMemberCode = budi.member_code;
    sitiMemberId = siti.id;
    sitiMemberCode = siti.member_code;
  });

  it("4. Admin tidak dihitung dua kali (deduplikasi keanggotaan)", async () => {
    // If admin attempts to add themselves again via POST /trips/:id/members
    const dupRes = await fetch(`${API_BASE}/trips/${groupTripId}/members`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: adminUser.name }),
    });
    expect(dupRes.status).toBe(400);

    // Verify member count in database
    const membersInDb = await sql`SELECT * FROM trip_members WHERE trip_id = ${groupTripId}`;
    expect(membersInDb.length).toBe(3);
    const adminRows = membersInDb.filter((m) => m.role === "admin");
    expect(adminRows.length).toBe(1);
  });

  it("5. Penambahan anggota lain tetap berfungsi", async () => {
    const addRes = await fetch(`${API_BASE}/trips/${groupTripId}/members`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: "Andi" }),
    });
    expect(addRes.status).toBe(201);
    const addJson = await addRes.json();
    expect(addJson.data.name).toBe("Andi");
    expect(addJson.data.role).toBe("member");
    expect(addJson.data.member_code).toMatch(/^MEM-[A-Z0-9]{6}$/);

    // Delete Andi to keep count predictable for remaining tests
    const delRes = await fetch(`${API_BASE}/trips/${groupTripId}/members/${addJson.data.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(delRes.status).toBe(200);
  });

  it("6. Jumlah peserta sesuai dengan jumlah keanggotaan aktif", async () => {
    const listRes = await fetch(`${API_BASE}/trips/${groupTripId}/members`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const listJson = await listRes.json();
    expect(listJson.count).toBe(3); // Ujang (Admin) + Budi + Siti
  });

  it("7. Member code tetap berfungsi untuk anggota lain", async () => {
    // Authenticate Budi
    const budiAuthRes = await fetch(`${API_BASE}/member/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: budiMemberCode }),
    });
    expect(budiAuthRes.status).toBe(200);
    const budiAuthData = await budiAuthRes.json();
    expect(budiAuthData.status).toBe("success");
    budiSessionToken = budiAuthData.token;

    // Authenticate Siti
    const sitiAuthRes = await fetch(`${API_BASE}/member/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: sitiMemberCode }),
    });
    expect(sitiAuthRes.status).toBe(200);
    const sitiAuthData = await sitiAuthRes.json();
    expect(sitiAuthData.status).toBe("success");
    sitiSessionToken = sitiAuthData.token;
  });

  it("8. Admin dapat mengakses fitur traveler untuk dirinya sendiri", async () => {
    // Admin creates personal checklist item on trip via admin session
    const chkRes = await fetch(`${API_BASE}/trips/${groupTripId}/checklists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Kamera & Baterai Cadangan" }),
    });
    expect(chkRes.status).toBe(201);

    // Admin can also authenticate with their own member_code on /member/auth (as entered on landing page)
    const adminAuthRes = await fetch(`${API_BASE}/member/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: adminMemberCode }),
    });
    expect(adminAuthRes.status).toBe(200);
    const adminAuthData = await adminAuthRes.json();
    expect(adminAuthData.status).toBe("success");
    expect(adminAuthData.member.name).toBe(adminUser.name);
    expect(adminAuthData.member.role).toBe("admin");
    expect(adminAuthData.token).toBeDefined();

    // Verify Admin can load /member/trip using that member session
    const memberTripRes = await fetch(`${API_BASE}/member/trip`, {
      headers: { Authorization: `Bearer ${adminAuthData.token}` },
    });
    expect(memberTripRes.status).toBe(200);
    const memberTripData = await memberTripRes.json();
    expect(memberTripData.data.trip.id).toBe(groupTripId);
    expect(memberTripData.data.member.name).toBe(adminUser.name);
  });

  // ── BUDGET TESTS ─────────────────────────────────────────────────────────

  it("9. Admin dapat membuat kategori estimasi", async () => {
    const cat1Res = await fetch(`${API_BASE}/trips/${groupTripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Tiket Transportasi",
        allocated_amount: 500000,
        notes: "Tiket kereta PP",
      }),
    });
    expect(cat1Res.status).toBe(201);
    const cat1Data = await cat1Res.json();
    tiketCatId = cat1Data.data.id;

    const cat2Res = await fetch(`${API_BASE}/trips/${groupTripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Penginapan Hotel",
        allocated_amount: 400000,
        notes: "Hotel 2 malam",
      }),
    });
    expect(cat2Res.status).toBe(201);
    const cat2Data = await cat2Res.json();
    hotelCatId = cat2Data.data.id;

    const cat3Res = await fetch(`${API_BASE}/trips/${groupTripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Kuliner & Makan",
        allocated_amount: 300000,
        notes: "Kuliner lokal",
      }),
    });
    expect(cat3Res.status).toBe(201);
    const cat3Data = await cat3Res.json();
    kulinerCatId = cat3Data.data.id;
  });

  it("10. Total estimasi per orang dihitung dengan benar (SUM allocated_amount)", async () => {
    const sumRes = await fetch(`${API_BASE}/trips/${groupTripId}/budget-summary`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(sumRes.status).toBe(200);
    const sumJson = await sumRes.json();

    // 500.000 + 400.000 + 300.000 = 1.200.000
    expect(sumJson.data.reference_budget_per_member).toBe(1200000);
    expect(sumJson.data.total_categories).toBe(3);
    expect(sumJson.data.active_member_count).toBe(3);

    // Verify aggregate calculation fields were completely removed
    expect(sumJson.data.total_spent).toBeUndefined();
    expect(sumJson.data.remaining_budget).toBeUndefined();
    expect(sumJson.data.is_over_budget).toBeUndefined();
    expect(sumJson.data.members_summary).toBeUndefined();
  });

  it("11. Admin dapat mengubah dan menghapus kategori sesuai aturan", async () => {
    // Create temporary category
    const tempRes = await fetch(`${API_BASE}/trips/${groupTripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Oleh-Oleh Khas",
        allocated_amount: 150000,
      }),
    });
    expect(tempRes.status).toBe(201);
    const tempCat = await tempRes.json();

    // Update category
    const updateRes = await fetch(
      `${API_BASE}/trips/${groupTripId}/budget-categories/${tempCat.data.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          allocated_amount: 200000,
          notes: "Bakpia dan suvenir",
        }),
      }
    );
    expect(updateRes.status).toBe(200);

    // Delete category
    const delRes = await fetch(
      `${API_BASE}/trips/${groupTripId}/budget-categories/${tempCat.data.id}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      }
    );
    expect(delRes.status).toBe(200);
  });

  it("12. Member dapat membuat catatan pengeluaran pribadi", async () => {
    // Budi logs personal expense
    const budiExpRes = await fetch(`${API_BASE}/member/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${budiSessionToken}`,
      },
      body: JSON.stringify({
        budget_category_id: kulinerCatId,
        description: "Gudeg Yu Djum",
        amount: 85000,
        expense_date: "2026-12-01",
      }),
    });
    expect(budiExpRes.status).toBe(201);
    const budiExpData = await budiExpRes.json();
    budiExpenseId = budiExpData.data.id;
    expect(budiExpData.data.member_id).toBe(budiMemberId);

    // Siti logs personal expense
    const sitiExpRes = await fetch(`${API_BASE}/member/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sitiSessionToken}`,
      },
      body: JSON.stringify({
        budget_category_id: tiketCatId,
        description: "Tiket Kereta Eksekutif",
        amount: 450000,
        expense_date: "2026-12-01",
      }),
    });
    expect(sitiExpRes.status).toBe(201);
    const sitiExpData = await sitiExpRes.json();
    sitiExpenseId = sitiExpData.data.id;
    expect(sitiExpData.data.member_id).toBe(sitiMemberId);
  });

  it("13. Perubahan pengeluaran tidak mengubah estimasi acuan trip", async () => {
    const sumRes = await fetch(`${API_BASE}/trips/${groupTripId}/budget-summary`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const sumJson = await sumRes.json();
    // Estimation remains strictly 1.200.000 despite Budi & Siti's personal expenses
    expect(sumJson.data.reference_budget_per_member).toBe(1200000);
  });

  it("14. Member dapat melihat catatan miliknya sendiri", async () => {
    const res = await fetch(`${API_BASE}/member/expenses`, {
      headers: { Authorization: `Bearer ${budiSessionToken}` },
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.length).toBe(1);
    expect(json.data[0].id).toBe(budiExpenseId);
    expect(json.data[0].description).toBe("Gudeg Yu Djum");
  });

  it("15. Member tidak dapat membaca transaksi member lain", async () => {
    // Siti requests her expenses - should only contain Siti's expense, not Budi's
    const res = await fetch(`${API_BASE}/member/expenses`, {
      headers: { Authorization: `Bearer ${sitiSessionToken}` },
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.length).toBe(1);
    expect(json.data[0].id).toBe(sitiExpenseId);
    expect(json.data.some((e: any) => e.id === budiExpenseId)).toBe(false);
  });

  it("16. Member dapat mengubah dan menghapus catatan miliknya sendiri", async () => {
    // Budi updates his own expense
    const patchRes = await fetch(`${API_BASE}/member/expenses/${budiExpenseId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${budiSessionToken}`,
      },
      body: JSON.stringify({
        description: "Gudeg Yu Djum + Krecek Tambahan",
        amount: 110000,
      }),
    });
    expect(patchRes.status).toBe(200);

    // Siti tries to update Budi's expense -> rejected with 403
    const attackRes = await fetch(`${API_BASE}/member/expenses/${budiExpenseId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sitiSessionToken}`,
      },
      body: JSON.stringify({ amount: 999999 }),
    });
    expect(attackRes.status).toBe(403);
  });

  it("17. Member tidak dapat mengubah kepemilikan transaksi melalui request body", async () => {
    // Budi tries to set member_id to Siti in PATCH payload
    const patchRes = await fetch(`${API_BASE}/member/expenses/${budiExpenseId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${budiSessionToken}`,
      },
      body: JSON.stringify({
        member_id: sitiMemberId,
      }),
    });
    expect(patchRes.status).toBe(200);

    // Verify in DB that member_id is STILL budiMemberId
    const [row] = await sql`SELECT member_id FROM expenses WHERE id = ${budiExpenseId}`;
    expect(row.member_id).toBe(budiMemberId);
  });

  it("18. Admin tidak dapat melihat catatan pengeluaran pribadi anggota lain", async () => {
    // Admin calls GET /trips/:id/expenses
    const adminExpRes = await fetch(`${API_BASE}/trips/${groupTripId}/expenses`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(adminExpRes.status).toBe(200);
    const adminExpJson = await adminExpRes.json();

    // Admin should see 0 expenses because Admin hasn't recorded personal expenses yet
    expect(adminExpJson.data.length).toBe(0);
    expect(adminExpJson.data.some((e: any) => e.id === budiExpenseId)).toBe(false);
    expect(adminExpJson.data.some((e: any) => e.id === sitiExpenseId)).toBe(false);

    // Admin cannot view Budi's expense by direct ID URL -> 404
    const directGetRes = await fetch(`${API_BASE}/trips/${groupTripId}/expenses/${budiExpenseId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(directGetRes.status).toBe(404);

    // Admin cannot edit Budi's personal expense -> 403
    const adminPatchBudiRes = await fetch(`${API_BASE}/trips/${groupTripId}/expenses/${budiExpenseId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ amount: 1000 }),
    });
    expect(adminPatchBudiRes.status).toBe(403);

    // Admin can record personal expense for himself
    const adminCreateRes = await fetch(`${API_BASE}/trips/${groupTripId}/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        budget_category_id: kulinerCatId,
        description: "Makan Malam Admin Bakmi Jowo",
        amount: 45000,
        expense_date: "2026-12-02",
      }),
    });
    expect(adminCreateRes.status).toBe(201);
    const adminCreatedJson = await adminCreateRes.json();
    adminExpenseId = adminCreatedJson.data.id;

    // Admin now sees only his own 1 expense
    const adminExpRes2 = await fetch(`${API_BASE}/trips/${groupTripId}/expenses`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminExpJson2 = await adminExpRes2.json();
    expect(adminExpJson2.data.length).toBe(1);
    expect(adminExpJson2.data[0].id).toBe(adminExpenseId);
  });

  it("19. Transaksi lama dengan member_id = null tidak hilang", async () => {
    // Insert a historical legacy expense with member_id = null
    const [legacy] = await sql`
      INSERT INTO expenses (trip_id, budget_category_id, member_id, description, amount, expense_date)
      VALUES (${groupTripId}, ${kulinerCatId}, NULL, 'Legacy Shared Expense 2025', 250000, '2025-01-01')
      RETURNING id, member_id, amount
    `;
    expect(legacy.id).toBeDefined();
    expect(legacy.member_id).toBeNull();

    // Verify it still exists in the database
    const [verify] = await sql`SELECT id, member_id, amount FROM expenses WHERE id = ${legacy.id}`;
    expect(verify).toBeDefined();
    expect(verify.member_id).toBeNull();
    expect(Number(verify.amount)).toBe(250000);

    // Clean up test legacy expense
    await sql`DELETE FROM expenses WHERE id = ${legacy.id}`;
  });
});
