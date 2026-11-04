import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import postgres from "postgres";

const API_BASE = "http://localhost:3001";
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) {
  throw new Error("DATABASE_URL environment variable is required to run tests.");
}
const sql = postgres(DB_URL);

describe("Trip Management API Tests", () => {
  const timestamp = Date.now();
  const userA = {
    name: "User Trip Owner",
    email: `trip_owner_${timestamp}@example.com`,
    password: "Password123!",
  };
  const userB = {
    name: "User Other Traveler",
    email: `trip_other_${timestamp}@example.com`,
    password: "Password123!",
  };

  let tokenA = "";
  let tokenB = "";
  let userIdA = "";
  let userIdB = "";
  let createdTripIdA = "";
  let createdTripCodeA = "";
  let createdGroupTripIdA = "";

  beforeAll(async () => {
    // 1. Register User A
    const regResA = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userA),
    });
    expect(regResA.status).toBe(201);

    // Login User A
    const loginResA = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userA.email, password: userA.password }),
    });
    const loginDataA = await loginResA.json();
    tokenA = loginDataA.token;
    userIdA = loginDataA.user.id;

    // 2. Register User B
    const regResB = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userB),
    });
    expect(regResB.status).toBe(201);

    // Login User B
    const loginResB = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: userB.email, password: userB.password }),
    });
    const loginDataB = await loginResB.json();
    tokenB = loginDataB.token;
    userIdB = loginDataB.user.id;
  });

  afterAll(async () => {
    // Clean up created test users and cascaded trips
    if (userIdA) {
      await sql`DELETE FROM users WHERE id = ${userIdA}`;
    }
    if (userIdB) {
      await sql`DELETE FROM users WHERE id = ${userIdB}`;
    }
    await sql.end();
  });

  // ── Create Trips Tests ────────────────────────────────────────────────────

  it("7. Unauthenticated trip creation is rejected with 401", async () => {
    const res = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tripName: "Solo Escape to Ubud",
        destination: "Ubud, Bali",
        tripType: "solo",
        startDate: "2026-11-01",
        endDate: "2026-11-05",
      }),
    });
    expect(res.status).toBe(401);
  });

  it("6. Missing required fields are rejected with 400", async () => {
    const res = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        tripName: "",
        destination: "Bali",
        tripType: "solo",
        startDate: "2026-11-01",
        endDate: "2026-11-05",
      }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.status).toBe("error");
    expect(data.message).toContain("wajib diisi");
  });

  it("6. Invalid dates (endDate < startDate) are rejected with 400", async () => {
    const res = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        tripName: "Invalid Date Trip",
        destination: "Bandung",
        tripType: "solo",
        startDate: "2026-11-10",
        endDate: "2026-11-05", // Earlier than start date!
      }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.message).toContain("tidak boleh lebih awal");
  });

  it("1, 3, 4, 5. Authenticated user can create a Solo Trip with unique Trip Code and past dates allowed", async () => {
    const res = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        tripName: "Solo Escape to Ubud",
        destination: "Ubud, Bali",
        tripType: "solo",
        startDate: "2024-05-01", // Past date test
        endDate: "2024-05-07",
        description: "Catatan liburan solo tahun lalu",
      }),
    });

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.status).toBe("success");
    expect(body.data.id).toBeDefined();
    expect(body.data.trip_name).toBe("Solo Escape to Ubud");
    expect(body.data.trip_type).toBe("solo");
    expect(body.data.trip_code).toMatch(/^TRP-[A-Z0-9]+$/);

    createdTripIdA = body.data.id;
    createdTripCodeA = body.data.trip_code;

    // Verify directly in DB that user_id was set to User A, not arbitrary
    const [dbRow] = await sql`SELECT user_id, trip_code FROM trips WHERE id = ${createdTripIdA}`;
    expect(dbRow.user_id).toBe(userIdA);
    expect(dbRow.trip_code).toBe(createdTripCodeA);
  });

  it("2. Authenticated user can create a Group Trip", async () => {
    const res = await fetch(`${API_BASE}/trips`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        tripName: "Sirkel Ke Labuan Bajo",
        destination: "Labuan Bajo, NTT",
        tripType: "group",
        startDate: "2026-12-20",
        endDate: "2026-12-25",
        description: "Rencana sailing komodo bersama kawan-kawan",
      }),
    });

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.data.trip_type).toBe("group");
    expect(body.data.trip_code).toMatch(/^TRP-[A-Z0-9]+$/);
    expect(body.data.trip_code).not.toBe(createdTripCodeA); // Unique!

    createdGroupTripIdA = body.data.id;
  });

  // ── List and Detail Tests ─────────────────────────────────────────────────

  it("8, 9. User sees only their own trips, User B has empty list initially", async () => {
    // User B list
    const resB = await fetch(`${API_BASE}/trips`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(resB.status).toBe(200);
    const dataB = await resB.json();
    expect(dataB.count).toBe(0);
    expect(dataB.data).toHaveLength(0);

    // User A list
    const resA = await fetch(`${API_BASE}/trips`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(resA.status).toBe(200);
    const dataA = await resA.json();
    expect(dataA.count).toBe(2);
    const tripIds = dataA.data.map((t: any) => t.id);
    expect(tripIds).toContain(createdTripIdA);
    expect(tripIds).toContain(createdGroupTripIdA);
  });

  it("10. Trip detail loads successfully for its owner", async () => {
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("success");
    expect(body.data.id).toBe(createdTripIdA);
    expect(body.data.trip_name).toBe("Solo Escape to Ubud");
    // Ensure owner id is not exposed in public safe data
    expect(body.data.user_id).toBeUndefined();
  });

  it("11. User B cannot read User A's trip by changing ID (returns 404)", async () => {
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.status).toBe("error");
  });

  it("12. Trip Code does not provide public access (unauthenticated /trips/:id fails)", async () => {
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`);
    expect(res.status).toBe(401);
  });

  // ── Edit Tests ────────────────────────────────────────────────────────────

  it("13, 17. Owner can update valid trip details and revalidates dates during update", async () => {
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        tripName: "Solo Escape to Ubud & Canggu",
        destination: "Canggu & Ubud, Bali",
        endDate: "2024-05-10",
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.trip_name).toBe("Solo Escape to Ubud & Canggu");
    expect(body.data.destination).toBe("Canggu & Ubud, Bali");
  });

  it("14. Invalid field values on update are rejected", async () => {
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        startDate: "2024-05-15", // After the current end date (2024-05-10)!
      }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.message).toContain("tidak boleh lebih awal");
  });

  it("15. User B cannot update User A's trip", async () => {
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({
        tripName: "Hacked by User B",
      }),
    });
    expect(res.status).toBe(404);

    // Verify in DB that trip name was NOT changed
    const [row] = await sql`SELECT trip_name FROM trips WHERE id = ${createdTripIdA}`;
    expect(row.trip_name).toBe("Solo Escape to Ubud & Canggu");
  });

  it("16. Client cannot reassign trip ownership via update payload", async () => {
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        user_id: userIdB, // Attempt to reassign owner
        id: "00000000-0000-0000-0000-000000000000",
        trip_code: "TRP-FORGED",
      }),
    });
    expect(res.status).toBe(200);

    // Verify in DB that owner and trip_code remain unchanged
    const [row] = await sql`SELECT user_id, trip_code FROM trips WHERE id = ${createdTripIdA}`;
    expect(row.user_id).toBe(userIdA);
    expect(row.trip_code).toBe(createdTripCodeA);
  });

  // ── Delete Tests ──────────────────────────────────────────────────────────

  it("20. User B cannot delete User A's trip", async () => {
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(res.status).toBe(404);

    // Verify still in DB
    const [row] = await sql`SELECT id FROM trips WHERE id = ${createdTripIdA}`;
    expect(row).toBeDefined();
  });

  it("19, 21, 22. Owner can permanently delete their trip and cascades related records safely", async () => {
    // Insert dummy itinerary and checklist item referencing createdTripIdA to test cascade
    await sql`
      INSERT INTO itineraries (trip_id, date, time, activity, location)
      VALUES (${createdTripIdA}, '2024-05-02', '14:00:00', 'Check-in Villa', 'Ubud')
    `;
    await sql`
      INSERT INTO checklists (trip_id, item, is_completed)
      VALUES (${createdTripIdA}, 'Paspor & Tiket', false)
    `;

    // Confirm they exist
    const itinBefore = await sql`SELECT id FROM itineraries WHERE trip_id = ${createdTripIdA}`;
    const checkBefore = await sql`SELECT id FROM checklists WHERE trip_id = ${createdTripIdA}`;
    expect(itinBefore).toHaveLength(1);
    expect(checkBefore).toHaveLength(1);

    // Delete trip
    const res = await fetch(`${API_BASE}/trips/${createdTripIdA}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("success");

    // Verify trip is permanently deleted
    const tripAfter = await sql`SELECT id FROM trips WHERE id = ${createdTripIdA}`;
    expect(tripAfter).toHaveLength(0);

    // Verify cascade deleted related itinerary and checklist without leaving orphaned rows
    const itinAfter = await sql`SELECT id FROM itineraries WHERE trip_id = ${createdTripIdA}`;
    const checkAfter = await sql`SELECT id FROM checklists WHERE trip_id = ${createdTripIdA}`;
    expect(itinAfter).toHaveLength(0);
    expect(checkAfter).toHaveLength(0);
  });

  // ── Regression & Dashboard Tests ──────────────────────────────────────────

  it("24. Existing authentication, profile, and session endpoints still function normally", async () => {
    const profileRes = await fetch(`${API_BASE}/users/me`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(profileRes.status).toBe(200);
    const profileData = await profileRes.json();
    expect(profileData.user.email).toBe(userA.email);

    const authMeRes = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(authMeRes.status).toBe(200);
  });

  it("Dashboard summary returns accurate counts for authenticated user", async () => {
    const summaryRes = await fetch(`${API_BASE}/trips/summary`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(summaryRes.status).toBe(200);
    const summaryData = await summaryRes.json();
    expect(summaryData.status).toBe("success");
    // User A has 1 remaining trip (createdGroupTripIdA) which is in the future (December 2026)
    expect(summaryData.summary.totalTrips).toBe(1);
    expect(summaryData.summary.upcomingTrips).toBe(1);
  });
});
