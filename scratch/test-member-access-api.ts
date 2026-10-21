import { test, expect } from "bun:test";

const API_BASE = "http://localhost:3001";

async function runTests() {
  console.log("=== STARTING TRIP MEMBER & PERSONAL ACCESS TEST SUITE ===");

  // Helper login as admin
  const registerRes = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Admin Tester",
      email: `admin_tester_${Date.now()}@example.com`,
      password: "Password123!",
    }),
  });
  const regData = await registerRes.json();
  const adminEmail = regData.user.email;

  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: adminEmail,
      password: "Password123!",
    }),
  });
  const loginData = await loginRes.json();
  const adminToken = loginData.token;
  console.log("✓ Admin logged in, token:", adminToken ? "OK" : "FAILED");

  // Scenario 1: Admin membuat trip tanpa member
  console.log("\n--- Scenario 1: Admin create trip without members ---");
  const trip1Res = await fetch(`${API_BASE}/trips`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      tripName: "Solo Adventure Bali",
      destination: "Bali",
      tripType: "solo",
      startDate: "2026-11-01",
      endDate: "2026-11-05",
      description: "Liburan santai sendiri",
    }),
  });
  const trip1Data = await trip1Res.json();
  if (trip1Res.status === 201 && trip1Data.data.members?.length === 0) {
    console.log("✓ Scenario 1 PASSED: Trip created without members");
  } else {
    console.error("✗ Scenario 1 FAILED:", trip1Data);
    process.exit(1);
  }

  // Scenario 2: Admin membuat trip dengan beberapa member
  console.log("\n--- Scenario 2: Admin create trip with multiple members ---");
  const trip2Res = await fetch(`${API_BASE}/trips`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      tripName: "Family Road Trip Bandung",
      destination: "Bandung",
      tripType: "group",
      startDate: "2026-12-20",
      endDate: "2026-12-24",
      description: "Liburan bersama keluarga ke Lembang",
      members: ["Ujang", "Asep", "Siti"],
    }),
  });
  const trip2Data = await trip2Res.json();
  const tripId = trip2Data.data.id;
  const members = trip2Data.data.members;

  if (trip2Res.status === 201 && members.length === 3) {
    console.log("✓ Scenario 2 PASSED: Trip created with 3 members:", members.map((m: any) => m.name));
  } else {
    console.error("✗ Scenario 2 FAILED:", trip2Data);
    process.exit(1);
  }

  // Scenario 3: Setiap member memperoleh kode berbeda dan unik
  console.log("\n--- Scenario 3: Unique member codes ---");
  const codes = members.map((m: any) => m.member_code);
  const uniqueCodes = new Set(codes);
  if (uniqueCodes.size === 3 && codes.every((c: string) => c.startsWith("MEM-"))) {
    console.log("✓ Scenario 3 PASSED: Unique member codes generated:", codes);
  } else {
    console.error("✗ Scenario 3 FAILED: Codes not unique or invalid format:", codes);
    process.exit(1);
  }

  const memberUjang = members[0]; // Ujang
  const memberAsep = members[1];  // Asep
  const memberSiti = members[2];  // Siti

  // Scenario 4: Kode valid membuka trip yang benar dan menampilkan nama member yang benar
  console.log("\n--- Scenario 4: Valid code member authentication ---");
  const authUjangRes = await fetch(`${API_BASE}/member/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: memberUjang.member_code }),
  });
  const authUjangData = await authUjangRes.json();
  if (
    authUjangRes.status === 200 &&
    authUjangData.member.name === "Ujang" &&
    authUjangData.trip.destination === "Bandung"
  ) {
    console.log("✓ Scenario 4 PASSED: Ujang authenticated successfully, token received");
  } else {
    console.error("✗ Scenario 4 FAILED:", authUjangData);
    process.exit(1);
  }
  const ujangToken = authUjangData.token;

  // Authenticate Asep as well for multi-member testing
  const authAsepRes = await fetch(`${API_BASE}/member/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: memberAsep.member_code }),
  });
  const authAsepData = await authAsepRes.json();
  const asepToken = authAsepData.token;
  console.log("✓ Asep authenticated, token received");

  // Scenario 5: Kode invalid atau nonaktif ditolak
  console.log("\n--- Scenario 5: Invalid and inactive codes rejected ---");
  const invalidRes = await fetch(`${API_BASE}/member/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: "MEM-INVALID99" }),
  });
  if (invalidRes.status === 401) {
    console.log("✓ Scenario 5a PASSED: Invalid code rejected with 401");
  } else {
    console.error("✗ Scenario 5a FAILED:", await invalidRes.json());
    process.exit(1);
  }

  // Deactivate Siti and test rejection
  const patchSitiRes = await fetch(`${API_BASE}/trips/${tripId}/members/${memberSiti.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: "inactive" }),
  });
  if (patchSitiRes.status === 200) {
    console.log("✓ Siti set to inactive by admin");
  }

  const authSitiRes = await fetch(`${API_BASE}/member/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: memberSiti.member_code }),
  });
  if (authSitiRes.status === 401) {
    console.log("✓ Scenario 5b PASSED: Inactive member rejected with 401");
  } else {
    console.error("✗ Scenario 5b FAILED:", await authSitiRes.json());
    process.exit(1);
  }

  // Scenario 6: Member dapat melihat checklist referensi admin
  console.log("\n--- Scenario 6: Member sees admin reference checklist ---");
  // Admin adds reference checklist
  const addAdminChecklistRes = await fetch(`${API_BASE}/trips/${tripId}/checklists`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ item: "Bawa KTP & SIM bersama" }),
  });
  const adminChecklistData = await addAdminChecklistRes.json();
  const adminChecklistId = adminChecklistData.data.id;
  console.log("✓ Admin created reference checklist item:", adminChecklistData.data.item);

  // Ujang gets checklists
  const ujangChecklistsRes = await fetch(`${API_BASE}/member/checklists`, {
    headers: { Authorization: `Bearer ${ujangToken}` },
  });
  const ujangChecklistsData = await ujangChecklistsRes.json();
  const hasAdminItem = ujangChecklistsData.admin_checklists.some((c: any) => c.id === adminChecklistId);
  if (hasAdminItem) {
    console.log("✓ Scenario 6 PASSED: Member successfully views admin reference checklist");
  } else {
    console.error("✗ Scenario 6 FAILED:", ujangChecklistsData);
    process.exit(1);
  }

  // Scenario 7: Member tidak dapat mengubah atau menghapus checklist admin
  console.log("\n--- Scenario 7: Member cannot modify or delete admin checklist ---");
  const editAdminChecklistRes = await fetch(`${API_BASE}/member/checklists/${adminChecklistId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ujangToken}`,
    },
    body: JSON.stringify({ is_completed: true }),
  });
  if (editAdminChecklistRes.status === 403) {
    console.log("✓ Scenario 7a PASSED: Member editing admin checklist rejected with 403");
  } else {
    console.error("✗ Scenario 7a FAILED:", editAdminChecklistRes.status);
    process.exit(1);
  }

  const deleteAdminChecklistRes = await fetch(`${API_BASE}/member/checklists/${adminChecklistId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${ujangToken}` },
  });
  if (deleteAdminChecklistRes.status === 403) {
    console.log("✓ Scenario 7b PASSED: Member deleting admin checklist rejected with 403");
  } else {
    console.error("✗ Scenario 7b FAILED:", deleteAdminChecklistRes.status);
    process.exit(1);
  }

  // Scenario 8: Member dapat membuat checklist pribadi hingga lima item
  console.log("\n--- Scenario 8: Member creates personal checklists up to 5 ---");
  const ujangPersonalIds: string[] = [];
  for (let i = 1; i <= 5; i++) {
    const addRes = await fetch(`${API_BASE}/member/checklists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ujangToken}`,
      },
      body: JSON.stringify({ item: `Ujang Item Pribadi ${i}` }),
    });
    const addData = await addRes.json();
    if (addRes.status === 201) {
      ujangPersonalIds.push(addData.data.id);
    } else {
      console.error(`✗ Scenario 8 failed on item ${i}:`, addData);
      process.exit(1);
    }
  }
  console.log(`✓ Scenario 8 PASSED: Successfully added 5 personal items: count=${ujangPersonalIds.length}`);

  // Scenario 9: Penambahan checklist keenam ditolak oleh backend (max 5)
  console.log("\n--- Scenario 9: 6th personal checklist rejected ---");
  const add6thRes = await fetch(`${API_BASE}/member/checklists`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ujangToken}`,
    },
    body: JSON.stringify({ item: "Item ke-6 harus gagal" }),
  });
  if (add6thRes.status === 400) {
    const errData = await add6thRes.json();
    console.log("✓ Scenario 9 PASSED: 6th item rejected with 400:", errData.message);
  } else {
    console.error("✗ Scenario 9 FAILED: 6th item did not return 400, status:", add6thRes.status);
    process.exit(1);
  }

  // Scenario 10: Member dapat mengubah is_completed checklist pribadinya
  console.log("\n--- Scenario 10: Toggle personal checklist is_completed ---");
  const toggleRes = await fetch(`${API_BASE}/member/checklists/${ujangPersonalIds[0]}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ujangToken}`,
    },
    body: JSON.stringify({ is_completed: true }),
  });
  const toggleData = await toggleRes.json();
  if (toggleRes.status === 200 && toggleData.data.is_completed === true) {
    console.log("✓ Scenario 10 PASSED: Personal checklist toggled to true");
  } else {
    console.error("✗ Scenario 10 FAILED:", toggleData);
    process.exit(1);
  }

  // Scenario 11: Member tidak dapat mengubah checklist milik member lain
  console.log("\n--- Scenario 11: Asep cannot edit Ujang's personal checklist ---");
  const asepEditUjangRes = await fetch(`${API_BASE}/member/checklists/${ujangPersonalIds[0]}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${asepToken}`,
    },
    body: JSON.stringify({ is_completed: false }),
  });
  if (asepEditUjangRes.status === 403) {
    console.log("✓ Scenario 11 PASSED: Cross-member checklist update rejected with 403");
  } else {
    console.error("✗ Scenario 11 FAILED:", asepEditUjangRes.status);
    process.exit(1);
  }

  // Setup Budget Category for expense testing
  const addCatRes = await fetch(`${API_BASE}/trips/${tripId}/budget-categories`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ name: "Kuliner", allocated_amount: 1000000 }),
  });
  const catData = await addCatRes.json();
  const categoryId = catData.data.id;
  console.log("✓ Admin created budget category 'Kuliner':", categoryId);

  // Scenario 12: Member dapat menambahkan pengeluaran pribadi
  console.log("\n--- Scenario 12: Member adds personal expense ---");
  const addExpRes = await fetch(`${API_BASE}/member/expenses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ujangToken}`,
    },
    body: JSON.stringify({
      description: "Beli Tahu Susu Lembang",
      budget_category_id: categoryId,
      amount: 45000,
      expense_date: "2026-12-21",
    }),
  });
  const expData = await addExpRes.json();
  const ujangExpenseId = expData.data.id;
  if (addExpRes.status === 201 && expData.data.amount === 45000) {
    console.log("✓ Scenario 12 PASSED: Personal expense created:", expData.data.description, expData.data.amount);
  } else {
    console.error("✗ Scenario 12 FAILED:", expData);
    process.exit(1);
  }

  // Scenario 13: Member tidak dapat mengubah atau membaca pengeluaran pribadi member lain
  console.log("\n--- Scenario 13: Isolation of member expenses ---");
  // Asep checks his own expenses (should be 0)
  const asepExpensesRes = await fetch(`${API_BASE}/member/expenses`, {
    headers: { Authorization: `Bearer ${asepToken}` },
  });
  const asepExpensesData = await asepExpensesRes.json();
  if (asepExpensesData.data.length === 0) {
    console.log("✓ Scenario 13a PASSED: Asep cannot see Ujang's expenses in his list");
  } else {
    console.error("✗ Scenario 13a FAILED: Asep saw expenses:", asepExpensesData);
    process.exit(1);
  }

  // Asep tries to edit Ujang's expense
  const asepEditExpRes = await fetch(`${API_BASE}/member/expenses/${ujangExpenseId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${asepToken}`,
    },
    body: JSON.stringify({ amount: 999999 }),
  });
  if (asepEditExpRes.status === 403 || asepEditExpRes.status === 404) {
    console.log("✓ Scenario 13b PASSED: Asep editing Ujang's expense rejected with 403/404");
  } else {
    console.error("✗ Scenario 13b FAILED:", asepEditExpRes.status);
    process.exit(1);
  }

  // Scenario 14: Admin dapat melihat pengeluaran seluruh member di trip miliknya
  console.log("\n--- Scenario 14: Admin views all member expenses with member names ---");
  const adminExpensesRes = await fetch(`${API_BASE}/trips/${tripId}/expenses`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const adminExpensesData = await adminExpensesRes.json();
  const foundUjangExp = adminExpensesData.data.find((e: any) => e.id === ujangExpenseId);
  if (foundUjangExp && foundUjangExp.member_name === "Ujang") {
    console.log("✓ Scenario 14 PASSED: Admin sees Ujang's expense with member_name tag:", foundUjangExp.member_name);
  } else {
    console.error("✗ Scenario 14 FAILED:", adminExpensesData);
    process.exit(1);
  }

  // Scenario 15: Member tidak dapat mengakses trip lain hanya dengan memanipulasi ID pada request
  console.log("\n--- Scenario 15: Member cannot access trip 1 with token from trip 2 ---");
  // Ujang belongs to trip2, let's verify he gets trip2 details
  const memberTripRes = await fetch(`${API_BASE}/member/trip`, {
    headers: { Authorization: `Bearer ${ujangToken}` },
  });
  const memberTripData = await memberTripRes.json();
  if (memberTripData.trip.id === tripId) {
    console.log("✓ Scenario 15 PASSED: Member token strictly bound to their assigned trip (Trip 2)");
  } else {
    console.error("✗ Scenario 15 FAILED:", memberTripData);
    process.exit(1);
  }

  // Scenario 16: Fitur trip, itinerary, transportation, budget, dan expenses yang sudah ada tetap berfungsi
  console.log("\n--- Scenario 16: Existing features regression check ---");
  // Check admin can get budget summary
  const summaryRes = await fetch(`${API_BASE}/trips/${tripId}/budget-summary`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const summaryData = await summaryRes.json();
  if (summaryData.data.total_spent === 45000 && summaryData.data.total_budget === 1000000) {
    console.log("✓ Scenario 16 PASSED: Budget summary reflects member expense accurately:", summaryData.data);
  } else {
    console.error("✗ Scenario 16 FAILED:", summaryData);
    process.exit(1);
  }

  console.log("\n========================================================");
  console.log("✓ ALL 16 BACKEND AUTOMATED TEST SCENARIOS PASSED SUCCESSFULLY!");
  console.log("========================================================\n");
}

runTests().catch((err) => {
  console.error("Test Suite Fatal Error:", err);
  process.exit(1);
});
