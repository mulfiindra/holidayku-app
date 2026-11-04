import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import postgres from "postgres";

const API_BASE = "http://localhost:3001";
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  throw new Error("DATABASE_URL environment variable is required to run tests.");
}
const sql = postgres(DB_URL);

describe("Checklist Individual Progress & Participant Isolation Tests", () => {
  const timestamp = Date.now();
  const adminUser = {
    name: "Checklist Admin",
    email: `chk_admin_${timestamp}@example.com`,
    password: "Password123!",
  };

  const otherAdmin = {
    name: "Other Admin",
    email: `chk_other_${timestamp}@example.com`,
    password: "Password123!",
  };

  let adminToken = "";
  let adminUserId = "";
  let otherAdminToken = "";
  let otherAdminTripId = "";

  let groupTripId = "";
  let groupTripCode = "";
  let soloTripId = "";

  // Members
  let adminMemberId = "";
  let adminMemberCode = "";

  let memberAMemberId = "";
  let memberAMemberCode = "";
  let memberASessionToken = "";

  let memberBMemberId = "";
  let memberBMemberCode = "";
  let memberBSessionToken = "";

  // Checklists
  let sharedItemPasporId = "";
  let sharedItemTiketId = "";
  let memberAPersonalItemId = "";

  beforeAll(async () => {
    // 1. Register & Login Main Admin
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

    // 2. Register & Login Other Admin (for isolation tests)
    const regOtherRes = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(otherAdmin),
    });
    expect(regOtherRes.status).toBe(201);

    const loginOtherRes = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: otherAdmin.email, password: otherAdmin.password }),
    });
    otherAdminToken = (await loginOtherRes.json()).token;

    // 3. Create Group Trip with Member A and Member B
    const createTripRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trip_name: "Trip Labuan Bajo 2026",
        destination: "Labuan Bajo",
        trip_type: "group",
        start_date: "2026-12-01",
        end_date: "2026-12-07",
        description: "Liburan bersama tim",
        members: ["Member A", "Member B"],
      }),
    });
    const tripData = await createTripRes.json();
    expect(createTripRes.status).toBe(201);
    groupTripId = tripData.data.id;
    groupTripCode = tripData.data.trip_code;

    const members: any[] = tripData.data.members;
    const adminMem = members.find((m) => m.role === "admin");
    const memA = members.find((m) => m.name === "Member A");
    const memB = members.find((m) => m.name === "Member B");

    adminMemberId = adminMem.id;
    adminMemberCode = adminMem.member_code;

    memberAMemberId = memA.id;
    memberAMemberCode = memA.member_code;

    memberBMemberId = memB.id;
    memberBMemberCode = memB.member_code;

    // 4. Authenticate Member A & Member B via /member/auth
    const authARes = await fetch(`${API_BASE}/member/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: memberAMemberCode }),
    });
    memberASessionToken = (await authARes.json()).token;

    const authBRes = await fetch(`${API_BASE}/member/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: memberBMemberCode }),
    });
    memberBSessionToken = (await authBRes.json()).token;

    // 5. Create Other Admin Trip (Trip Lain)
    const otherTripRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${otherAdminToken}`,
      },
      body: JSON.stringify({
        trip_name: "Trip Bali Rahasia",
        destination: "Bali",
        trip_type: "solo",
        start_date: "2026-11-10",
        end_date: "2026-11-15",
      }),
    });
    otherAdminTripId = (await otherTripRes.json()).data.id;
  });

  afterAll(async () => {
    // Cleanup created trips
    if (groupTripId) {
      await sql`DELETE FROM trips WHERE id = ${groupTripId}`;
    }
    if (soloTripId) {
      await sql`DELETE FROM trips WHERE id = ${soloTripId}`;
    }
    if (otherAdminTripId) {
      await sql`DELETE FROM trips WHERE id = ${otherAdminTripId}`;
    }
    if (adminUserId) {
      await sql`DELETE FROM users WHERE id = ${adminUserId}`;
    }
    await sql.end();
  });

  it("1. Admin membuat checklist bersama", async () => {
    const res = await fetch(`${API_BASE}/trips/${groupTripId}/checklists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Paspor & KTP" }),
    });
    const data = await res.json();
    expect(res.status).toBe(201);
    expect(data.status).toBe("success");
    expect(data.data.item).toBe("Paspor & KTP");
    expect(data.data.member_id).toBeNull();
    sharedItemPasporId = data.data.id;

    // Tambah item kedua
    const res2 = await fetch(`${API_BASE}/trips/${groupTripId}/checklists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Tiket Pesawat PP" }),
    });
    sharedItemTiketId = (await res2.json()).data.id;
  });

  it("2. Checklist baru muncul sebagai belum selesai untuk seluruh peserta", async () => {
    // Member A views checklist
    const resA = await fetch(`${API_BASE}/member/checklists`, {
      headers: { Authorization: `Bearer ${memberASessionToken}` },
    });
    const dataA = await resA.json();
    expect(resA.status).toBe(200);
    expect(dataA.items.length).toBe(2);
    expect(dataA.items[0].is_completed).toBe(false);
    expect(dataA.items[1].is_completed).toBe(false);
    expect(dataA.summary.completed_items).toBe(0);
    expect(dataA.summary.progress_percentage).toBe(0);

    // Member B views checklist
    const resB = await fetch(`${API_BASE}/member/checklists`, {
      headers: { Authorization: `Bearer ${memberBSessionToken}` },
    });
    const dataB = await resB.json();
    expect(resB.status).toBe(200);
    expect(dataB.items.every((i: any) => i.is_completed === false)).toBe(true);
    expect(dataB.summary.progress_percentage).toBe(0);
  });

  it("3. Admin memiliki status sendiri (diakses via session Admin tanpa member code)", async () => {
    const resAdmin = await fetch(`${API_BASE}/member/checklists?trip_id=${groupTripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const dataAdmin = await resAdmin.json();
    expect(resAdmin.status).toBe(200);
    expect(dataAdmin.items.length).toBe(2);
    expect(dataAdmin.summary.completed_items).toBe(0);
  });

  it("4. Member A mencentang item pertama (Paspor)", async () => {
    const res = await fetch(`${API_BASE}/member/checklists/${sharedItemPasporId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberASessionToken}`,
      },
      body: JSON.stringify({ is_completed: true }),
    });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.data.is_completed).toBe(true);
    expect(data.data.source).toBe("trip");

    // Verifikasi progres Member A naik menjadi 50%
    const listRes = await fetch(`${API_BASE}/member/checklists`, {
      headers: { Authorization: `Bearer ${memberASessionToken}` },
    });
    const listData = await listRes.json();
    expect(listData.summary.completed_items).toBe(1);
    expect(listData.summary.progress_percentage).toBe(50);
  });

  it("5. Member B tetap belum selesai untuk item Paspor", async () => {
    const resB = await fetch(`${API_BASE}/member/checklists`, {
      headers: { Authorization: `Bearer ${memberBSessionToken}` },
    });
    const dataB = await resB.json();
    const pasporB = dataB.items.find((i: any) => i.id === sharedItemPasporId);
    expect(pasporB.is_completed).toBe(false);
    expect(dataB.summary.completed_items).toBe(0);
    expect(dataB.summary.progress_percentage).toBe(0);
  });

  it("6. Member B dapat mencentang item secara independen (centang Tiket)", async () => {
    const res = await fetch(`${API_BASE}/member/checklists/${sharedItemTiketId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberBSessionToken}`,
      },
      body: JSON.stringify({ is_completed: true }),
    });
    expect(res.status).toBe(200);

    // Member B sekarang punya Tiket = true, Paspor = false
    const listB = await (
      await fetch(`${API_BASE}/member/checklists`, {
        headers: { Authorization: `Bearer ${memberBSessionToken}` },
      })
    ).json();
    const pasporB = listB.items.find((i: any) => i.id === sharedItemPasporId);
    const tiketB = listB.items.find((i: any) => i.id === sharedItemTiketId);
    expect(pasporB.is_completed).toBe(false);
    expect(tiketB.is_completed).toBe(true);

    // Member A tetap punya Paspor = true, Tiket = false
    const listA = await (
      await fetch(`${API_BASE}/member/checklists`, {
        headers: { Authorization: `Bearer ${memberASessionToken}` },
      })
    ).json();
    const pasporA = listA.items.find((i: any) => i.id === sharedItemPasporId);
    const tiketA = listA.items.find((i: any) => i.id === sharedItemTiketId);
    expect(pasporA.is_completed).toBe(true);
    expect(tiketA.is_completed).toBe(false);
  });

  it("7. Checklist personal hanya muncul pada pemiliknya", async () => {
    // Member A membuat checklist personal
    const res = await fetch(`${API_BASE}/member/checklists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberASessionToken}`,
      },
      body: JSON.stringify({ item: "Obat Maag & Alergi", is_completed: false }),
    });
    const data = await res.json();
    expect(res.status).toBe(201);
    expect(data.data.source).toBe("personal");
    memberAPersonalItemId = data.data.id;

    // Member A melihat 3 item (2 bersama + 1 personal)
    const listA = await (
      await fetch(`${API_BASE}/member/checklists`, {
        headers: { Authorization: `Bearer ${memberASessionToken}` },
      })
    ).json();
    expect(listA.items.length).toBe(3);
    expect(listA.summary.personal_count).toBe(1);

    // Member B HANYA melihat 2 item bersama, obat maag tidak muncul
    const listB = await (
      await fetch(`${API_BASE}/member/checklists`, {
        headers: { Authorization: `Bearer ${memberBSessionToken}` },
      })
    ).json();
    expect(listB.items.length).toBe(2);
    expect(listB.items.some((i: any) => i.id === memberAPersonalItemId)).toBe(false);
  });

  it("8. Member B tidak dapat mengubah checklist personal milik Member A", async () => {
    const res = await fetch(`${API_BASE}/member/checklists/${memberAPersonalItemId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberBSessionToken}`,
      },
      body: JSON.stringify({ is_completed: true }),
    });
    expect(res.status).toBe(403);
  });

  it("9. Admin tidak dapat mengubah checklist personal peserta via endpoint Admin", async () => {
    const res = await fetch(`${API_BASE}/trips/${groupTripId}/checklists/${memberAPersonalItemId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Diubah Oleh Admin" }),
    });
    expect(res.status).toBe(404);
  });

  it("10. Admin hanya dapat mengubah dan menghapus checklist bersama", async () => {
    // Admin update nama item bersama Paspor
    const res = await fetch(`${API_BASE}/trips/${groupTripId}/checklists/${sharedItemPasporId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Paspor, Visa & KTP Asli" }),
    });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.data.item).toBe("Paspor, Visa & KTP Asli");
  });

  it("11. Admin tidak dapat mengubah status bersama melalui endpoint Admin (is_completed diabaikan)", async () => {
    const res = await fetch(`${API_BASE}/trips/${groupTripId}/checklists/${sharedItemPasporId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ is_completed: true }),
    });
    expect(res.status).toBe(200);

    // Nilai checklists.is_completed tetap false di database
    const [row] = await sql`SELECT is_completed FROM checklists WHERE id = ${sharedItemPasporId}`;
    expect(row.is_completed).toBe(false);
  });

  it("12. Checklist bersama yang dihapus membersihkan completion terkait (CASCADE)", async () => {
    // Pastikan ada completion di DB untuk sharedItemTiketId
    const completionsBefore = await sql`
      SELECT id FROM checklist_completions WHERE checklist_id = ${sharedItemTiketId}
    `;
    expect(completionsBefore.length).toBeGreaterThan(0);

    // Admin menghapus Tiket
    const delRes = await fetch(`${API_BASE}/trips/${groupTripId}/checklists/${sharedItemTiketId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(delRes.status).toBe(200);

    // Verifikasi completion terkait terhapus bersih otomatis
    const completionsAfter = await sql`
      SELECT id FROM checklist_completions WHERE checklist_id = ${sharedItemTiketId}
    `;
    expect(completionsAfter.length).toBe(0);
  });

  it("13. Penghapusan checklist bersama tidak menghapus checklist personal", async () => {
    const [personalItem] = await sql`
      SELECT id FROM checklists WHERE id = ${memberAPersonalItemId}
    `;
    expect(personalItem).toBeDefined();
    expect(personalItem.id).toBe(memberAPersonalItemId);
  });

  it("14. Peserta tidak dapat mengakses Trip lain", async () => {
    // Member A mencoba membuat checklist pada Trip milik Other Admin
    const res = await fetch(`${API_BASE}/member/checklists/${memberAPersonalItemId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberASessionToken}`,
      },
      body: JSON.stringify({ item: "Hacking Trip" }),
    });
    // Berhasil pada trip miliknya, tetapi tidak bisa ke trip lain
    const listOther = await fetch(`${API_BASE}/member/checklists?trip_id=${otherAdminTripId}`, {
      headers: { Authorization: `Bearer ${memberASessionToken}` },
    });
    // Token member terikat ke session.tripId, query trip lain diabaikan dan tetap membaca session.tripId
    const dataOther = await listOther.json();
    expect(dataOther.admin_checklists.every((c: any) => c.trip_id === groupTripId)).toBe(true);
  });

  it("15. Admin tidak dapat mengakses Trip yang bukan miliknya", async () => {
    const res = await fetch(`${API_BASE}/trips/${otherAdminTripId}/checklists`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(404);
  });

  it("16. Admin dapat mengakses checklist sebagai peserta tanpa member code", async () => {
    // Admin mencentang item Paspor untuk progres dirinya
    const res = await fetch(`${API_BASE}/member/checklists/${sharedItemPasporId}?trip_id=${groupTripId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ is_completed: true }),
    });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.data.is_completed).toBe(true);

    // Admin juga dapat membuat checklist pribadi untuk dirinya sendiri
    const postRes = await fetch(`${API_BASE}/member/checklists?trip_id=${groupTripId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Kamera Admin Sony A7" }),
    });
    expect(postRes.status).toBe(201);
  });

  it("17. Batas 5 item personal tetap berlaku dan terlindungi dari request concurrent", async () => {
    // Member B saat ini memiliki 0 personal item.
    // Kirim 6 request concurrent
    const promises = Array.from({ length: 6 }).map((_, i) =>
      fetch(`${API_BASE}/member/checklists`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${memberBSessionToken}`,
        },
        body: JSON.stringify({ item: `Personal Item B #${i + 1}` }),
      })
    );

    const results = await Promise.all(promises);
    const successCount = results.filter((r) => r.status === 201).length;
    const rejectedCount = results.filter((r) => r.status === 400).length;

    expect(successCount).toBe(5);
    expect(rejectedCount).toBe(1);

    // Total di DB tepat 5
    const [countRow] = await sql`
      SELECT COUNT(*)::int AS count
      FROM checklists
      WHERE trip_id = ${groupTripId} AND member_id = ${memberBMemberId}
    `;
    expect(countRow.count).toBe(5);
  });

  it("18. Progres 0% ketika tidak ada item (pencegahan division by zero)", async () => {
    // Buat trip kosong
    const emptyTripRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trip_name: "Trip Tanpa Checklist",
        destination: "Lombok",
        trip_type: "solo",
        start_date: "2026-11-20",
        end_date: "2026-11-25",
      }),
    });
    const emptyTripId = (await emptyTripRes.json()).data.id;

    const res = await fetch(`${API_BASE}/member/checklists?trip_id=${emptyTripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.summary.total_items).toBe(0);
    expect(data.summary.completed_items).toBe(0);
    expect(data.summary.progress_percentage).toBe(0);

    await sql`DELETE FROM trips WHERE id = ${emptyTripId}`;
  });

  it("19. Solo Trip berfungsi dengan Admin sebagai peserta tunggal", async () => {
    const soloRes = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trip_name: "Solo Backpacker Yogya",
        destination: "Yogyakarta",
        trip_type: "solo",
        start_date: "2026-11-01",
        end_date: "2026-11-05",
      }),
    });
    soloTripId = (await soloRes.json()).data.id;

    // Tambah checklist kebutuhan trip
    await fetch(`${API_BASE}/trips/${soloTripId}/checklists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Tiket Kereta Taksaka" }),
    });

    // Admin buka sebagai peserta
    const listRes = await fetch(`${API_BASE}/member/checklists?trip_id=${soloTripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const listData = await listRes.json();
    expect(listData.items.length).toBe(1);
    expect(listData.items[0].item).toBe("Tiket Kereta Taksaka");
  });

  it("20. Group Trip berfungsi penuh dengan banyak peserta", async () => {
    const membersCount = await sql`
      SELECT COUNT(*)::int AS count
      FROM trip_members
      WHERE trip_id = ${groupTripId} AND status = 'active'
    `;
    // Admin, Member A, Member B
    expect(membersCount[0].count).toBe(3);
  });

  // ── Skenario Autentikasi Admin & Member Access ──────────────────────────────

  it("21. Admin dapat membuka checklist pribadinya tanpa menggunakan member code (Scenario 1)", async () => {
    const res = await fetch(`${API_BASE}/member/checklists?trip_id=${groupTripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe("success");
    expect(Array.isArray(data.items)).toBe(true);
    expect(data.summary).toBeDefined();
    expect(data.personal_checklists.every((p: any) => p.member_id === adminMemberId)).toBe(true);
  });

  it("22. Admin dapat menyelesaikan shared checklist miliknya sendiri (Scenario 2)", async () => {
    const patchRes = await fetch(`${API_BASE}/member/checklists/${sharedItemPasporId}?trip_id=${groupTripId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ is_completed: true }),
    });
    expect(patchRes.status).toBe(200);
    const data = await patchRes.json();
    expect(data.data.is_completed).toBe(true);

    const [comp] = await sql`
      SELECT is_completed FROM checklist_completions
      WHERE checklist_id = ${sharedItemPasporId} AND member_id = ${adminMemberId}
    `;
    expect(comp.is_completed).toBe(true);
  });

  it("23. Status checklist Admin tidak mengubah status Member lain (Scenario 3)", async () => {
    // Check Member B's completion for Paspor
    const [compB] = await sql`
      SELECT is_completed FROM checklist_completions
      WHERE checklist_id = ${sharedItemPasporId} AND member_id = ${memberBMemberId}
    `;
    // Member B has not checked Paspor or is false
    expect(compB?.is_completed ?? false).toBe(false);

    const resB = await fetch(`${API_BASE}/member/checklists`, {
      headers: { Authorization: `Bearer ${memberBSessionToken}` },
    });
    const dataB = await resB.json();
    const itemPasporB = dataB.items.find((i: any) => i.id === sharedItemPasporId);
    expect(itemPasporB.is_completed).toBe(false);
  });

  let adminCreatedPersonalId = "";
  it("24. Admin dapat menambahkan personal checklist miliknya sendiri (Scenario 4)", async () => {
    const postRes = await fetch(`${API_BASE}/member/checklists?trip_id=${groupTripId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Powerbank Admin 20000mAh" }),
    });
    expect(postRes.status).toBe(201);
    const data = await postRes.json();
    expect(data.data.item).toBe("Powerbank Admin 20000mAh");
    expect(data.data.member_id).toBe(adminMemberId);
    adminCreatedPersonalId = data.data.id;
  });

  it("25. Admin tidak dapat mengakses checklist Admin dari Trip lain (Scenario 5)", async () => {
    const res = await fetch(`${API_BASE}/member/checklists?trip_id=${otherAdminTripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    // Should be rejected because adminUser is not owner or admin participant of otherAdminTripId
    expect(res.status).toBe(401);
  });

  it("26. Admin tidak dapat mengakses atau memodifikasi checklist Member lain (Scenario 6)", async () => {
    const res = await fetch(`${API_BASE}/member/checklists/${memberAPersonalItemId}?trip_id=${groupTripId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ item: "Admin Hijacked Item" }),
    });
    // Cannot edit personal checklist of another member (Forbidden)
    expect(res.status).toBe(403);
  });

  it("27. Member tetap dapat login dan mengakses checklist menggunakan alur lama (Scenario 7)", async () => {
    const authRes = await fetch(`${API_BASE}/member/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: memberAMemberCode }),
    });
    expect(authRes.status).toBe(200);
    const authData = await authRes.json();
    expect(authData.status).toBe("success");
    expect(authData.token).toBeDefined();

    const tripRes = await fetch(`${API_BASE}/member/trip`, {
      headers: { Authorization: `Bearer ${authData.token}` },
    });
    expect(tripRes.status).toBe(200);
    const tripData = await tripRes.json();
    expect(tripData.data.member.name).toBe("Member A");

    const checkRes = await fetch(`${API_BASE}/member/checklists`, {
      headers: { Authorization: `Bearer ${authData.token}` },
    });
    expect(checkRes.status).toBe(200);
    const checkData = await checkRes.json();
    expect(Array.isArray(checkData.items)).toBe(true);
  });

  it("28. Member tidak dapat mengakses atau memodifikasi checklist Admin (Scenario 8)", async () => {
    const res = await fetch(`${API_BASE}/member/checklists/${adminCreatedPersonalId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberASessionToken}`,
      },
      body: JSON.stringify({ item: "Member Tampered Admin Item" }),
    });
    // Cannot edit personal checklist of another member (Forbidden)
    expect(res.status).toBe(403);
  });

  it("29. Session Admin yang tidak valid ditolak (Scenario 9)", async () => {
    const resTrip = await fetch(`${API_BASE}/member/trip?trip_id=${groupTripId}`, {
      headers: { Authorization: "Bearer invalid_admin_token_xyz" },
    });
    expect(resTrip.status).toBe(401);

    const resCheck = await fetch(`${API_BASE}/member/checklists?trip_id=${groupTripId}`, {
      headers: { Authorization: "Bearer invalid_admin_token_xyz" },
    });
    expect(resCheck.status).toBe(401);
  });

  it("30. Session Member yang tidak valid ditolak (Scenario 10)", async () => {
    const resTrip = await fetch(`${API_BASE}/member/trip`, {
      headers: { Authorization: "Bearer mem_invalid_token_xyz" },
    });
    expect(resTrip.status).toBe(401);

    const resCheck = await fetch(`${API_BASE}/member/checklists`, {
      headers: { Authorization: "Bearer mem_invalid_token_xyz" },
    });
    expect(resCheck.status).toBe(401);
  });

  it("31. Admin dapat mengakses /member/trip menggunakan Admin session langsung", async () => {
    const res = await fetch(`${API_BASE}/member/trip?trip_id=${groupTripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe("success");
    expect(data.data.trip.id).toBe(groupTripId);
    expect(data.data.member.role).toBe("admin");
    expect(data.data.member.id).toBe(adminMemberId);
  });

  it("32. Admin dapat mengakses dan mengelola pengeluaran pribadi via /member/expenses menggunakan Admin session", async () => {
    // Ensure a budget category exists for the trip
    let [cat] = await sql`
      SELECT id FROM budget_categories WHERE trip_id = ${groupTripId} LIMIT 1
    `;
    if (!cat) {
      [cat] = await sql`
        INSERT INTO budget_categories (trip_id, name, allocated_amount)
        VALUES (${groupTripId}, 'Konsumsi', 500000)
        RETURNING id
      `;
    }

    // 1. Create personal expense
    const postRes = await fetch(`${API_BASE}/member/expenses?trip_id=${groupTripId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        description: "Beli Cemilan Admin",
        budget_category_id: cat.id,
        amount: 50000,
        expense_date: "2026-12-02",
      }),
    });
    expect(postRes.status).toBe(201);
    const postData = await postRes.json();
    const expenseId = postData.data.id;
    expect(postData.data.member_id).toBe(adminMemberId);

    // 2. List personal expenses
    const listRes = await fetch(`${API_BASE}/member/expenses?trip_id=${groupTripId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(listData.data.some((e: any) => e.id === expenseId)).toBe(true);

    // 3. Delete personal expense
    const delRes = await fetch(`${API_BASE}/member/expenses/${expenseId}?trip_id=${groupTripId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(delRes.status).toBe(200);
  });
});
