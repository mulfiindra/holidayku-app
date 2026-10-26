import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import postgres from "postgres";

const API_BASE = "http://localhost:3001";
const DB_URL = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(DB_URL);

describe("Fix Budget Calculation: Per-Member Budget Reference", () => {
  const timestamp = Date.now();
  const adminUser = {
    name: "Admin Budget Tester",
    email: `admin_budget_${timestamp}@example.com`,
    password: "Password123!",
  };

  let adminToken = "";
  let adminUserId = "";
  let tripId = "";
  let tripCode = "";

  // Members
  let ujangMemberId = "";
  let ujangMemberCode = "";
  let ujangSessionToken = "";

  let budiMemberId = "";
  let budiMemberCode = "";
  let budiSessionToken = "";

  let sitiMemberId = "";
  let sitiMemberCode = "";
  let sitiSessionToken = "";

  // Categories
  let kulinerCatId = "";
  let zeroCatId = "";

  // Solo Trip (no extra members)
  let soloTripId = "";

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

    // 2. Create Group Trip (creator is automatically added as admin member in trip_members)
    const tripRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trip_name: `Group Budget Trip ${timestamp}`,
        destination: "Bandung, Jawa Barat",
        trip_type: "group",
        start_date: "2026-11-01",
        end_date: "2026-11-05",
        description: "Test trip for per-member budget reference",
      }),
    });
    expect(tripRes.status).toBe(201);
    const tripData = await tripRes.json();
    tripId = tripData.data.id;
    tripCode = tripData.data.trip_code;

    // 3. Add Members: Ujang, Budi, Siti (total active members = 4 including creator)
    const addMember = async (name: string) => {
      const res = await fetch(`${API_BASE}/trips/${tripId}/members`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ name }),
      });
      expect(res.status).toBe(201);
      const data = await res.json();
      return { id: data.data.id, member_code: data.data.member_code };
    };

    const ujang = await addMember("Ujang");
    ujangMemberId = ujang.id;
    ujangMemberCode = ujang.member_code;

    const budi = await addMember("Budi");
    budiMemberId = budi.id;
    budiMemberCode = budi.member_code;

    const siti = await addMember("Siti");
    sitiMemberId = siti.id;
    sitiMemberCode = siti.member_code;

    // 4. Authenticate each member to obtain session tokens
    const authMember = async (code: string) => {
      const res = await fetch(`${API_BASE}/member/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      return data.token;
    };

    ujangSessionToken = await authMember(ujangMemberCode);
    budiSessionToken = await authMember(budiMemberCode);
    sitiSessionToken = await authMember(sitiMemberCode);

    // 5. Admin creates budget category "Kuliner & Minuman" with Rp500,000 per member reference
    const catRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Kuliner & Minuman",
        allocated_amount: 500000,
        icon: "food",
        color: "#F59E0B",
      }),
    });
    expect(catRes.status).toBe(201);
    const catData = await catRes.json();
    kulinerCatId = catData.data.id;
  });

  afterAll(async () => {
    // Clean up test data
    if (tripId) {
      await fetch(`${API_BASE}/trips/${tripId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
    }
    if (soloTripId) {
      await fetch(`${API_BASE}/trips/${soloTripId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
    }
    if (adminUserId) {
      await sql`DELETE FROM users WHERE id = ${adminUserId}`;
    }
    await sql.end();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 1: A member's expense affects only that member's budget usage
  // ───────────────────────────────────────────────────────────────────────────
  it("1. A member's expense affects only that member's budget usage", async () => {
    // Ujang records Rp50,000
    const expRes = await fetch(`${API_BASE}/member/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-member-token": ujangSessionToken,
      },
      body: JSON.stringify({
        budget_category_id: kulinerCatId,
        amount: 50000,
        expense_date: "2026-11-02",
        description: "Makan Siang Ujang",
      }),
    });
    expect(expRes.status).toBe(201);

    // Fetch Ujang's personal budget summary
    const summaryRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": ujangSessionToken },
    });
    expect(summaryRes.status).toBe(200);
    const summaryData = await summaryRes.json();
    expect(summaryData.status).toBe("success");

    const personal = summaryData.data.personal_summary;
    expect(personal.total_allocated).toBe(500000);
    expect(personal.total_spent).toBe(50000);
    expect(personal.remaining_amount).toBe(450000);
    expect(personal.used_percentage).toBe(10);
    expect(personal.is_over_budget).toBe(false);

    // Also check member trip overview category breakdown
    const tripOverviewRes = await fetch(`${API_BASE}/member/trip`, {
      headers: { "x-member-token": ujangSessionToken },
    });
    const tripOverviewData = await tripOverviewRes.json();
    const kuliner = tripOverviewData.data.budget_categories.find((c: any) => c.id === kulinerCatId);
    expect(kuliner).toBeDefined();
    expect(kuliner.spent_amount).toBe(50000);
    expect(kuliner.remaining_amount).toBe(450000);
    expect(kuliner.is_over_budget).toBe(false);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 2: Expenses from two members are counted separately
  // ───────────────────────────────────────────────────────────────────────────
  it("2. Expenses from two members are counted separately", async () => {
    // Budi records Rp450,000 in Kuliner & Minuman
    const budiExpRes = await fetch(`${API_BASE}/member/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-member-token": budiSessionToken,
      },
      body: JSON.stringify({
        budget_category_id: kulinerCatId,
        amount: 450000,
        expense_date: "2026-11-02",
        description: "Kuliner Seafood Budi",
      }),
    });
    expect(budiExpRes.status).toBe(201);

    // Verify Budi's summary
    const budiSummaryRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": budiSessionToken },
    });
    const budiSummaryData = await budiSummaryRes.json();
    const budiPersonal = budiSummaryData.data.personal_summary;
    expect(budiPersonal.total_spent).toBe(450000);
    expect(budiPersonal.remaining_amount).toBe(50000);
    expect(budiPersonal.used_percentage).toBe(90);
    expect(budiPersonal.is_over_budget).toBe(false);

    // Verify Ujang's summary remains isolated at 50,000
    const ujangSummaryRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": ujangSessionToken },
    });
    const ujangSummaryData = await ujangSummaryRes.json();
    const ujangPersonal = ujangSummaryData.data.personal_summary;
    expect(ujangPersonal.total_spent).toBe(50000);
    expect(ujangPersonal.remaining_amount).toBe(450000);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 3: Another member's expenses do not affect current member's remaining allocation
  // ───────────────────────────────────────────────────────────────────────────
  it("3. Another member's expenses do not affect current member's remaining allocation", async () => {
    // Siti records Rp200,000 in Kuliner & Minuman
    const sitiExpRes = await fetch(`${API_BASE}/member/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-member-token": sitiSessionToken,
      },
      body: JSON.stringify({
        budget_category_id: kulinerCatId,
        amount: 200000,
        expense_date: "2026-11-03",
        description: "Makan Malam Siti",
      }),
    });
    expect(sitiExpRes.status).toBe(201);

    // Siti: allocated 500,000, spent 200,000, remaining 300,000
    const sitiSummaryRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": sitiSessionToken },
    });
    const sitiData = (await sitiSummaryRes.json()).data.personal_summary;
    expect(sitiData.total_spent).toBe(200000);
    expect(sitiData.remaining_amount).toBe(300000);
    expect(sitiData.is_over_budget).toBe(false);

    // Confirm Ujang is STILL 50,000 spent and 450,000 remaining
    const ujangRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": ujangSessionToken },
    });
    const ujangData = (await ujangRes.json()).data.personal_summary;
    expect(ujangData.total_spent).toBe(50000);
    expect(ujangData.remaining_amount).toBe(450000);

    // Confirm Budi is STILL 450,000 spent and 50,000 remaining
    const budiRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": budiSessionToken },
    });
    const budiData = (await budiRes.json()).data.personal_summary;
    expect(budiData.total_spent).toBe(450000);
    expect(budiData.remaining_amount).toBe(50000);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 4: Per-member over-budget status is calculated independently
  // ───────────────────────────────────────────────────────────────────────────
  it("4. Per-member over-budget status is calculated independently", async () => {
    // Budi records an extra Rp100,000 (Budi total = 550,000 > 500,000)
    const extraExpRes = await fetch(`${API_BASE}/member/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-member-token": budiSessionToken,
      },
      body: JSON.stringify({
        budget_category_id: kulinerCatId,
        amount: 100000,
        expense_date: "2026-11-03",
        description: "Camilan Mewah Budi (Over Budget)",
      }),
    });
    expect(extraExpRes.status).toBe(201);

    // Check Budi: over-budget = true
    const budiRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": budiSessionToken },
    });
    const budiData = (await budiRes.json()).data.personal_summary;
    expect(budiData.total_spent).toBe(550000);
    expect(budiData.remaining_amount).toBe(-50000);
    expect(budiData.is_over_budget).toBe(true);

    // Check Ujang: unaffected, over-budget = false
    const ujangRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": ujangSessionToken },
    });
    const ujangData = (await ujangRes.json()).data.personal_summary;
    expect(ujangData.is_over_budget).toBe(false);
    expect(ujangData.remaining_amount).toBe(450000);

    // Check Siti: unaffected, over-budget = false
    const sitiRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": sitiSessionToken },
    });
    const sitiData = (await sitiRes.json()).data.personal_summary;
    expect(sitiData.is_over_budget).toBe(false);
    expect(sitiData.remaining_amount).toBe(300000);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 5: Aggregate trip spending remains correct (N x A reference capacity)
  // ───────────────────────────────────────────────────────────────────────────
  it("5. Aggregate trip spending remains correct and compares against N x A reference capacity", async () => {
    // 4 active members (Admin + Ujang + Budi + Siti), reference Rp500,000 => combined capacity 2,000,000
    // Total spent so far = 50,000 (Ujang) + 550,000 (Budi) + 200,000 (Siti) = 800,000
    const catListRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(catListRes.status).toBe(200);
    const catListData = await catListRes.json();
    const kulinerCat = catListData.data.find((c: any) => c.id === kulinerCatId);

    expect(kulinerCat).toBeDefined();
    expect(kulinerCat.allocated_amount).toBe(500000); // Per member reference
    expect(kulinerCat.member_count).toBe(4);
    expect(kulinerCat.total_reference_amount).toBe(2000000); // 4 x 500,000
    expect(kulinerCat.total_spent).toBe(800000);
    expect(kulinerCat.unassigned_spent).toBe(0);
    expect(kulinerCat.members_spending.length).toBe(4);

    // Check member breakdown within category
    const ujangSpending = kulinerCat.members_spending.find((m: any) => m.member_id === ujangMemberId);
    expect(ujangSpending.spent_amount).toBe(50000);
    expect(ujangSpending.remaining_amount).toBe(450000);
    expect(ujangSpending.is_over_budget).toBe(false);

    const budiSpending = kulinerCat.members_spending.find((m: any) => m.member_id === budiMemberId);
    expect(budiSpending.spent_amount).toBe(550000);
    expect(budiSpending.remaining_amount).toBe(-50000);
    expect(budiSpending.is_over_budget).toBe(true);

    // Check GET /trips/:id/budget-summary
    const summaryRes = await fetch(`${API_BASE}/trips/${tripId}/budget-summary`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(summaryRes.status).toBe(200);
    const summaryData = await summaryRes.json();
    const summary = summaryData.data.summary;

    expect(summary.reference_budget_per_member).toBe(500000);
    expect(summary.member_count).toBe(4);
    expect(summary.total_reference_budget).toBe(2000000);
    expect(summary.total_spent).toBe(800000);
    expect(summary.remaining_reference).toBe(1200000);
    expect(summary.over_budget_members_count).toBe(1);

    // Ensure total spent (800,000) is NOT compared against 500,000 as though it were over-budget
    expect(summary.is_over_reference).toBe(false); // 800,000 < 2,000,000
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 6: Admin-created or unassigned expenses are handled separately and consistently
  // ───────────────────────────────────────────────────────────────────────────
  it("6. Admin-created or unassigned expenses are handled separately and consistently", async () => {
    // Admin creates an expense with member_id = null (shared group expense)
    const adminExpRes = await fetch(`${API_BASE}/trips/${tripId}/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        budget_category_id: kulinerCatId,
        amount: 150000,
        expense_date: "2026-11-04",
        description: "Air Mineral & Snack Rombongan (Admin / Bersama)",
      }),
    });
    expect(adminExpRes.status).toBe(201);
    const adminExpData = await adminExpRes.json();
    expect(adminExpData.data.member_id).toBeNull();
    expect(adminExpData.data.member_name).toBeNull();

    // Check budget categories
    const catListRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const catListData = await catListRes.json();
    const kulinerCat = catListData.data.find((c: any) => c.id === kulinerCatId);

    // Total spent increased by 150,000 => 800,000 + 150,000 = 950,000
    expect(kulinerCat.total_spent).toBe(950000);
    expect(kulinerCat.unassigned_spent).toBe(150000);

    // Personal member spending is completely unaffected
    const ujangRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": ujangSessionToken },
    });
    const ujangData = (await ujangRes.json()).data.personal_summary;
    expect(ujangData.total_spent).toBe(50000); // Still 50,000

    const budiRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": budiSessionToken },
    });
    const budiData = (await budiRes.json()).data.personal_summary;
    expect(budiData.total_spent).toBe(550000); // Still 550,000
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 7: Editing or deleting an expense recalculates the relevant member's summary
  // ───────────────────────────────────────────────────────────────────────────
  it("7. Editing or deleting an expense recalculates the relevant member's summary", async () => {
    // List Budi's expenses to find the 100,000 extra expense
    const budiExpensesRes = await fetch(`${API_BASE}/member/expenses`, {
      headers: { "x-member-token": budiSessionToken },
    });
    const budiExpenses = (await budiExpensesRes.json()).data;
    const overExp = budiExpenses.find((e: any) => e.amount === 100000);
    expect(overExp).toBeDefined();

    // Edit the expense from 100,000 to 20,000 => Budi total becomes 470,000 (< 500,000)
    const patchRes = await fetch(`${API_BASE}/member/expenses/${overExp.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-member-token": budiSessionToken,
      },
      body: JSON.stringify({
        amount: 20000,
        description: "Camilan Murah Budi (Adjusted)",
      }),
    });
    expect(patchRes.status).toBe(200);

    // Verify Budi is now NOT over budget
    const budiResAfterEdit = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": budiSessionToken },
    });
    const budiDataAfterEdit = (await budiResAfterEdit.json()).data.personal_summary;
    expect(budiDataAfterEdit.total_spent).toBe(470000);
    expect(budiDataAfterEdit.remaining_amount).toBe(30000);
    expect(budiDataAfterEdit.is_over_budget).toBe(false);

    // Delete that 20,000 expense
    const delRes = await fetch(`${API_BASE}/member/expenses/${overExp.id}`, {
      method: "DELETE",
      headers: { "x-member-token": budiSessionToken },
    });
    expect(delRes.status).toBe(200);

    // Verify Budi's total spent is back to exactly 450,000
    const budiResAfterDel = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": budiSessionToken },
    });
    const budiDataAfterDel = (await budiResAfterDel.json()).data.personal_summary;
    expect(budiDataAfterDel.total_spent).toBe(450000);
    expect(budiDataAfterDel.remaining_amount).toBe(50000);

    // Admin category total spent should now be: 50,000 (Ujang) + 450,000 (Budi) + 200,000 (Siti) + 150,000 (unassigned) = 850,000
    const catListRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const kulinerCat = (await catListRes.json()).data.find((c: any) => c.id === kulinerCatId);
    expect(kulinerCat.total_spent).toBe(850000);
    expect(kulinerCat.over_budget_members_count).toBe(0);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 8: Zero allocation and trips without members do not cause invalid calculations
  // ───────────────────────────────────────────────────────────────────────────
  it("8. Zero allocation and trips without members do not cause invalid calculations", async () => {
    // Create category with 0 allocation
    const zeroCatRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Biaya Darurat (Nol Acuan)",
        allocated_amount: 0,
        icon: "alert",
        color: "#EF4444",
      }),
    });
    expect(zeroCatRes.status).toBe(201);
    zeroCatId = (await zeroCatRes.json()).data.id;

    // Member Ujang records 25,000 in zero allocation category
    const zeroExpRes = await fetch(`${API_BASE}/member/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-member-token": ujangSessionToken,
      },
      body: JSON.stringify({
        budget_category_id: zeroCatId,
        amount: 25000,
        expense_date: "2026-11-04",
        description: "Obat pusing Ujang",
      }),
    });
    expect(zeroExpRes.status).toBe(201);

    // Check Ujang's personal summary: used_percentage shouldn't be NaN/infinite crash
    const ujangRes = await fetch(`${API_BASE}/member/budget-summary`, {
      headers: { "x-member-token": ujangSessionToken },
    });
    const ujangData = (await ujangRes.json()).data;
    const emergencyCat = ujangData.categories.find((c: any) => c.id === zeroCatId);
    expect(emergencyCat).toBeDefined();
    expect(emergencyCat.spent_amount).toBe(25000);
    expect(emergencyCat.remaining_amount).toBe(-25000);
    expect(emergencyCat.is_over_budget).toBe(true);
    expect(typeof emergencyCat.used_percentage).toBe("number");
    expect(isNaN(emergencyCat.used_percentage)).toBe(false);

    // Create a Solo Trip with 0 extra members
    const soloRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trip_name: `Solo Trip Zero Members ${timestamp}`,
        destination: "Yogyakarta",
        trip_type: "solo",
        start_date: "2026-12-01",
        end_date: "2026-12-05",
      }),
    });
    expect(soloRes.status).toBe(201);
    soloTripId = (await soloRes.json()).data.id;

    // Create category on solo trip
    const soloCatRes = await fetch(`${API_BASE}/trips/${soloTripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Transportasi Solo",
        allocated_amount: 300000,
      }),
    });
    expect(soloCatRes.status).toBe(201);

    // Fetch budget summary for solo trip
    const soloSummaryRes = await fetch(`${API_BASE}/trips/${soloTripId}/budget-summary`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(soloSummaryRes.status).toBe(200);
    const soloSummaryData = (await soloSummaryRes.json()).data.summary;
    // When solo trip, default multiplier is 1
    expect(soloSummaryData.total_reference_budget).toBe(300000);
    expect(soloSummaryData.total_spent).toBe(0);
    expect(isNaN(soloSummaryData.used_percentage)).toBe(false);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TEST 9: Existing category CRUD and expense CRUD behavior remains functional
  // ───────────────────────────────────────────────────────────────────────────
  it("9. Existing category CRUD and expense CRUD behavior remains functional", async () => {
    // Create new category "Akomodasi Hotel"
    const createCatRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Akomodasi Hotel",
        allocated_amount: 1000000,
        icon: "hotel",
        color: "#3B82F6",
      }),
    });
    expect(createCatRes.status).toBe(201);
    const catId = (await createCatRes.json()).data.id;

    // Update category
    const updateCatRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories/${catId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: "Akomodasi & Villa",
        allocated_amount: 1200000,
      }),
    });
    expect(updateCatRes.status).toBe(200);
    const updatedData = (await updateCatRes.json()).data;
    expect(updatedData.name).toBe("Akomodasi & Villa");
    expect(updatedData.allocated_amount).toBe(1200000);

    // Admin creates expense with member assignment (assigning to Siti)
    const adminExpForSitiRes = await fetch(`${API_BASE}/trips/${tripId}/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        budget_category_id: catId,
        member_id: sitiMemberId,
        amount: 250000,
        expense_date: "2026-11-02",
        description: "Uang muka kamar Siti dibayar Admin",
      }),
    });
    expect(adminExpForSitiRes.status).toBe(201);
    const expData = (await adminExpForSitiRes.json()).data;
    expect(expData.member_id).toBe(sitiMemberId);
    expect(expData.member_name).toBe("Siti");

    // Cannot delete category that has expenses
    const deleteProtectedRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories/${catId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(deleteProtectedRes.status).toBe(400);

    // Admin deletes the expense
    const delExpRes = await fetch(`${API_BASE}/trips/${tripId}/expenses/${expData.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(delExpRes.status).toBe(200);

    // Now deleting the empty category succeeds
    const deleteSuccessRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories/${catId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(deleteSuccessRes.status).toBe(200);
  });
});
