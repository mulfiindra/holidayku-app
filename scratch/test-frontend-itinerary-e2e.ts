import postgres from "postgres";

const WEB_BASE = "http://localhost:3000";
const API_BASE = "http://localhost:3001";
const DB_URL = "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(DB_URL);

let passCount = 0;
let failCount = 0;

function assert(condition: boolean, testName: string, detail?: any) {
  if (condition) {
    console.log(`✅ PASS | ${testName}`);
    if (detail) console.log(`       ↳ ${detail}`);
    passCount++;
  } else {
    console.error(`❌ FAIL | ${testName}`);
    if (detail) console.error(`       ↳ Detail:`, detail);
    failCount++;
  }
}

async function runE2E() {
  console.log("=================================================");
  console.log("   HOLIDAYKU FULL E2E FRONTEND & API TEST        ");
  console.log("=================================================");

  const timestamp = Date.now();
  const user1 = {
    name: "Traveler Utama",
    email: `traveler_${timestamp}@holidayku.test`,
    password: "Password123!",
  };
  const user2 = {
    name: "Traveler Lain",
    email: `traveler_other_${timestamp}@holidayku.test`,
    password: "Password123!",
  };

  // 1. Register User 1 & User 2
  const regRes1 = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(user1),
  });
  assert(regRes1.status === 201, "User 1 registered via API");

  const regRes2 = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(user2),
  });
  assert(regRes2.status === 201, "User 2 registered via API");

  // 2. Login via Next.js Route Handler /api/auth/login to get cookie
  const loginRes1 = await fetch(`${WEB_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: user1.email, password: user1.password }),
  });
  assert(loginRes1.status === 200, "User 1 login via Next.js route handler");
  const cookie1 = (loginRes1.headers.get("set-cookie") || "").split(";")[0];
  assert(!!cookie1, "User 1 received session cookie");

  const loginRes2 = await fetch(`${WEB_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: user2.email, password: user2.password }),
  });
  assert(loginRes2.status === 200, "User 2 login via Next.js route handler");
  const cookie2 = (loginRes2.headers.get("set-cookie") || "").split(";")[0];
  assert(!!cookie2, "User 2 received session cookie");

  // 3. User 1 creates a trip via Next.js /api/trips
  const createTripRes = await fetch(`${WEB_BASE}/api/trips`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie1 },
    body: JSON.stringify({
      tripName: "Liburan ke Jogja",
      destination: "Yogyakarta, Indonesia",
      tripType: "solo",
      startDate: "2026-12-01",
      endDate: "2026-12-05",
      description: "Eksplorasi budaya dan kuliner Jogja",
    }),
  });
  const createTripData = await createTripRes.json();
  assert(createTripRes.status === 201, "Trip created via Next.js route handler");
  const tripId = createTripData.data?.id;
  assert(!!tripId, `Obtained trip ID: ${tripId}`);

  // 4. Fetch itineraries via Next.js route handler (should be empty initially)
  const getInitItinRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`, {
    headers: { Cookie: cookie1 },
  });
  const getInitItinData = await getInitItinRes.json();
  assert(
    getInitItinRes.status === 200 && getInitItinData.count === 0 && getInitItinData.data.length === 0,
    "GET /api/trips/:id/itineraries returns empty array for new trip"
  );

  // 5. Test validation on POST /api/trips/:id/itineraries
  // 5a. Empty activity
  const invalidActRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie1 },
    body: JSON.stringify({
      date: "2026-12-01",
      activity: "   ",
    }),
  });
  assert(invalidActRes.status === 400, "Empty activity is rejected by Next.js route handler with 400");

  // 5b. Date out of trip range
  const outOfRangeRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie1 },
    body: JSON.stringify({
      date: "2026-12-10",
      activity: "Aktivitas di luar tanggal trip",
    }),
  });
  assert(outOfRangeRes.status === 400, "Date outside trip range is rejected by API with 400");

  // 6. Create valid agenda 1
  const createItin1Res = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie1 },
    body: JSON.stringify({
      date: "2026-12-01",
      time: "09:00",
      activity: "Tiba di Stasiun Tugu & Sarapan Gudeg",
      location: "Stasiun Tugu Yogyakarta",
      description: "Naik becak ke penginapan setelah sarapan",
    }),
  });
  const createItin1Data = await createItin1Res.json();
  assert(createItin1Res.status === 201, "Agenda 1 created via Next.js route handler with 201");
  const itin1Id = createItin1Data.data?.id;
  assert(!!itin1Id, `Agenda 1 ID: ${itin1Id}`);

  // 7. Create valid agenda 2 (Day 2)
  const createItin2Res = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie1 },
    body: JSON.stringify({
      date: "2026-12-02",
      time: "16:00",
      activity: "Sunset di Candi Ratu Boko",
      location: "Sleman, DIY",
      description: "Siapkan kamera dan tiket masuk",
    }),
  });
  const createItin2Data = await createItin2Res.json();
  assert(createItin2Res.status === 201, "Agenda 2 created via Next.js route handler with 201");
  const itin2Id = createItin2Data.data?.id;

  // 8. Fetch list of agendas via Next.js route handler
  const getItinListRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`, {
    headers: { Cookie: cookie1 },
  });
  const getItinListData = await getItinListRes.json();
  assert(
    getItinListRes.status === 200 &&
    getItinListData.count === 2 &&
    getItinListData.data[0].id === itin1Id &&
    getItinListData.data[1].id === itin2Id,
    "GET /api/trips/:id/itineraries returns both agendas sorted chronologically"
  );

  // 9. Get detail of Agenda 1
  const getDetailRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries/${itin1Id}`, {
    headers: { Cookie: cookie1 },
  });
  const getDetailData = await getDetailRes.json();
  assert(
    getDetailRes.status === 200 && getDetailData.data?.activity === "Tiba di Stasiun Tugu & Sarapan Gudeg",
    "GET /api/trips/:id/itineraries/:itineraryId returns correct detail"
  );

  // 10. Update Agenda 1 via PATCH
  const patchRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries/${itin1Id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie1 },
    body: JSON.stringify({
      time: "09:30",
      activity: "Tiba di Stasiun Tugu, Sarapan Gudeg & Check-in Hotel",
    }),
  });
  const patchData = await patchRes.json();
  assert(
    patchRes.status === 200 &&
    patchData.data?.time === "09:30:00" &&
    patchData.data?.activity === "Tiba di Stasiun Tugu, Sarapan Gudeg & Check-in Hotel" &&
    patchData.data?.location === "Stasiun Tugu Yogyakarta",
    "PATCH updates fields and preserves untouched location and description"
  );

  // 11. Security & Cross-user Authorization checks via Next.js routes
  // User 2 tries to GET User 1's trip itineraries
  const user2GetRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`, {
    headers: { Cookie: cookie2 },
  });
  assert(user2GetRes.status === 404, "User 2 cannot list User 1's itineraries (blocked with 404)");

  // User 2 tries to POST to User 1's trip
  const user2PostRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie2 },
    body: JSON.stringify({
      date: "2026-12-01",
      activity: "Aktivitas Hacker",
    }),
  });
  assert(user2PostRes.status === 404, "User 2 cannot add itinerary to User 1's trip (blocked with 404)");

  // User 2 tries to PATCH User 1's agenda
  const user2PatchRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries/${itin1Id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie2 },
    body: JSON.stringify({ activity: "Hacked Activity" }),
  });
  assert(user2PatchRes.status === 404, "User 2 cannot edit User 1's agenda (blocked with 404)");

  // User 2 tries to DELETE User 1's agenda
  const user2DelRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries/${itin1Id}`, {
    method: "DELETE",
    headers: { Cookie: cookie2 },
  });
  assert(user2DelRes.status === 404, "User 2 cannot delete User 1's agenda (blocked with 404)");

  // Unauthenticated request (no cookie)
  const unauthRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries`);
  assert(unauthRes.status === 401, "Unauthenticated request is rejected with 401");

  // 12. Delete Agenda 2 by User 1
  const delItinRes = await fetch(`${WEB_BASE}/api/trips/${tripId}/itineraries/${itin2Id}`, {
    method: "DELETE",
    headers: { Cookie: cookie1 },
  });
  assert(delItinRes.status === 200, "User 1 can delete their own agenda with 200");

  // Verify Agenda 2 is deleted from database
  const [dbItin2] = await sql`SELECT * FROM itineraries WHERE id = ${itin2Id}`;
  assert(!dbItin2, "Agenda 2 confirmed deleted from PostgreSQL");

  const [dbItin1] = await sql`SELECT * FROM itineraries WHERE id = ${itin1Id}`;
  assert(!!dbItin1, "Agenda 1 still exists in PostgreSQL");

  // 13. Delete Trip by User 1 and verify cascade delete
  const delTripRes = await fetch(`${WEB_BASE}/api/trips/${tripId}`, {
    method: "DELETE",
    headers: { Cookie: cookie1 },
  });
  assert(delTripRes.status === 200, "Trip deleted by User 1 with 200");

  const orphanItins = await sql`SELECT * FROM itineraries WHERE trip_id = ${tripId}`;
  assert(orphanItins.length === 0, "All remaining itineraries cascade-deleted when trip was deleted");

  console.log("=================================================");
  console.log(`TOTAL PASS: ${passCount}`);
  console.log(`TOTAL FAIL: ${failCount}`);
  console.log("=================================================");

  await sql.end();
  if (failCount > 0) process.exit(1);
}

runE2E().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
