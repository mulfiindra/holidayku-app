import postgres from "../apps/api/node_modules/postgres";
import { runChromeBrowserVerification } from "./verify-chrome-browser";

const WEB_BASE = "http://localhost:3000";
const API_BASE = "http://localhost:3001";
const DB_URL = "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(DB_URL);

interface WorkflowResult {
  suite: string;
  workflow: string;
  status: "PASS" | "FAIL";
  details?: string;
}

const results: WorkflowResult[] = [];

function record(suite: string, workflow: string, pass: boolean, details?: string) {
  results.push({
    suite,
    workflow,
    status: pass ? "PASS" : "FAIL",
    details,
  });
  const icon = pass ? "✅ PASS" : "❌ FAIL";
  console.log(`${icon} | [${suite}] ${workflow}${details ? ` -> ${details}` : ""}`);
}

async function runRuntimeVerification() {
  console.log("=================================================================");
  console.log("   HOLIDAYKU FULL RUNTIME WORKFLOW VERIFICATION (E2E & NEXT.JS) ");
  console.log("=================================================================\n");

  const timestamp = Date.now();
  const testUser = {
    name: "Runtime Test Traveler",
    email: `traveler_rt_${timestamp}@holidayku.test`,
    password: "Password123!",
  };

  const adminUser = {
    name: "Runtime Super Admin",
    email: `admin_rt_${timestamp}@holidayku.test`,
    password: "AdminPassword123!",
  };

  const blockTargetUser = {
    name: "Block Target User",
    email: `block_target_${timestamp}@holidayku.test`,
    password: "TargetPassword123!",
  };

  let userToken = "";
  let userCookie = "";
  let userId = "";

  let adminToken = "";
  let adminCookie = "";
  let adminUserId = "";

  let testTripId = "";
  let memberCode = "";
  let memberId = "";
  let memberToken = "";
  let memberCookie = "";

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. AUTHENTICATION WORKFLOW
  // ─────────────────────────────────────────────────────────────────────────────
  console.log("\n--- 1. AUTHENTICATION SUITE ---");

  // 1.1 Unauthenticated access to protected route redirects to login
  const unauthRes = await fetch(`${WEB_BASE}/dashboard`, {
    redirect: "manual",
  });
  const isRedirect = unauthRes.status === 307 || unauthRes.status === 302 || unauthRes.status === 308;
  const redirectLocation = unauthRes.headers.get("location") || "";
  record(
    "Authentication",
    "Unauthenticated access to /dashboard redirects to /login",
    isRedirect && redirectLocation.includes("/login"),
    `Status ${unauthRes.status}, location: ${redirectLocation}`
  );

  // 1.2 Register test user via API
  const regRes = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(testUser),
  });
  const regData = await regRes.json();
  record(
    "Authentication",
    "Register user via API",
    regRes.status === 201 && regData.user?.email === testUser.email,
    `Status ${regRes.status}, user: ${regData.user?.email}`
  );
  userId = regData.user?.id;

  // 1.3 Login with invalid credentials via Next.js Route Handler
  const invalidLoginRes = await fetch(`${WEB_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testUser.email, password: "WrongPassword!" }),
  });
  const invalidLoginData = await invalidLoginRes.json();
  record(
    "Authentication",
    "Login with invalid credentials rejected",
    invalidLoginRes.status === 401 && invalidLoginData.status === "error",
    `Status ${invalidLoginRes.status}, msg: ${invalidLoginData.message}`
  );

  // 1.4 Login with valid credentials via Next.js Route Handler
  const validLoginRes = await fetch(`${WEB_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testUser.email, password: testUser.password }),
  });
  const validLoginData = await validLoginRes.json();
  const rawCookie = validLoginRes.headers.get("set-cookie") || "";
  userCookie = rawCookie.split(";")[0];
  userToken = validLoginData.token || (userCookie.includes("=") ? userCookie.split("=")[1] : "");
  record(
    "Authentication",
    "Login with valid credentials succeeds & issues session cookie",
    validLoginRes.status === 200 && validLoginData.status === "success" && !!userCookie,
    `Status ${validLoginRes.status}, user: ${validLoginData.user?.name}`
  );

  // 1.5 Access /dashboard with authenticated session cookie
  const dashRes = await fetch(`${WEB_BASE}/dashboard`, {
    headers: { Cookie: userCookie },
  });
  record(
    "Authentication",
    "Navigate /dashboard with session cookie succeeds",
    dashRes.status === 200,
    `Status ${dashRes.status}`
  );

  // 1.6 Logout via Next.js Route Handler
  const logoutRes = await fetch(`${WEB_BASE}/api/auth/logout`, {
    method: "POST",
    headers: { Cookie: userCookie },
  });
  const logoutData = await logoutRes.json();
  const logoutCookieHeader = logoutRes.headers.get("set-cookie") || "";
  record(
    "Authentication",
    "Logout invalidates session and clears cookie",
    logoutRes.status === 200 && logoutData.status === "success",
    `Status ${logoutRes.status}, Set-Cookie cleared: ${logoutCookieHeader.includes("Max-Age=0") || logoutCookieHeader.includes("expires=")}`
  );

  // Re-login test user for subsequent suites
  const reloginRes = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testUser.email, password: testUser.password }),
  });
  const reloginData = await reloginRes.json();
  userToken = reloginData.token;
  userCookie = `holidayku_session=${userToken}`;

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. TRIP MANAGEMENT WORKFLOW
  // ─────────────────────────────────────────────────────────────────────────────
  console.log("\n--- 2. TRIP MANAGEMENT SUITE ---");

  // 2.1 View empty trip list
  const listTripsRes = await fetch(`${WEB_BASE}/api/trips`, {
    headers: { Cookie: userCookie },
  });
  const listTripsData = await listTripsRes.json();
  record(
    "Trip Management",
    "GET /api/trips returns initial trip list",
    listTripsRes.status === 200 && Array.isArray(listTripsData.data),
    `Status ${listTripsRes.status}, count: ${listTripsData.data?.length}`
  );

  // 2.2 Create trip (Group trip)
  const createTripRes = await fetch(`${WEB_BASE}/api/trips`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      tripName: "E2E Runtime Verification Trip - Bali",
      destination: "Denpasar, Bali, Indonesia",
      tripType: "group",
      startDate: "2026-12-10",
      endDate: "2026-12-15",
      description: "Testing end to end modularized backend runtime",
    }),
  });
  const createTripData = await createTripRes.json();
  testTripId = createTripData.data?.id;
  record(
    "Trip Management",
    "POST /api/trips creates group trip",
    createTripRes.status === 201 && !!testTripId,
    `Status ${createTripRes.status}, tripId: ${testTripId}`
  );

  // 2.3 View trip details
  const getTripDetailRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}`, {
    headers: { Cookie: userCookie },
  });
  const getTripDetailData = await getTripDetailRes.json();
  record(
    "Trip Management",
    "GET /api/trips/:id returns correct trip details",
    getTripDetailRes.status === 200 && getTripDetailData.data?.trip_name === "E2E Runtime Verification Trip - Bali",
    `Status ${getTripDetailRes.status}, name: ${getTripDetailData.data?.trip_name}`
  );

  // 2.4 Update trip information
  const updateTripRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      tripName: "Updated Bali Holiday E2E",
      destination: "Ubud, Gianyar, Bali, Indonesia",
      description: "Updated description for verification",
    }),
  });
  const updateTripData = await updateTripRes.json();
  record(
    "Trip Management",
    "PATCH /api/trips/:id updates trip info",
    updateTripRes.status === 200 && updateTripData.data?.trip_name === "Updated Bali Holiday E2E",
    `Status ${updateTripRes.status}, updated name: ${updateTripData.data?.trip_name}`
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. TRIP COMPONENTS (Itinerary, Transportation, Budget, Expenses, Checklist)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log("\n--- 3. TRIP COMPONENTS CRUD SUITE ---");

  // 3.1 Itinerary CRUD
  const createItinRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/itineraries`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      date: "2026-12-10",
      time: "10:00",
      activity: "Check in Hotel Ubud",
      location: "Ubud Resort & Spa",
      description: "Santai sejenak",
    }),
  });
  const createItinData = await createItinRes.json();
  const itinId = createItinData.data?.id;
  record(
    "Trip Components",
    "POST /api/trips/:id/itineraries creates itinerary item",
    createItinRes.status === 201 && !!itinId,
    `Status ${createItinRes.status}, itinId: ${itinId}`
  );

  const getItinRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/itineraries/${itinId}`, {
    headers: { Cookie: userCookie },
  });
  const getItinData = await getItinRes.json();
  record(
    "Trip Components",
    "GET /api/trips/:id/itineraries/:itineraryId returns itinerary detail",
    getItinRes.status === 200 && getItinData.data?.activity === "Check in Hotel Ubud",
    `Status ${getItinRes.status}`
  );

  const updateItinRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/itineraries/${itinId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      time: "10:30",
      activity: "Check in Hotel Ubud & Welcome Drink",
    }),
  });
  record(
    "Trip Components",
    "PATCH /api/trips/:id/itineraries/:itineraryId updates activity",
    updateItinRes.status === 200,
    `Status ${updateItinRes.status}`
  );

  // 3.2 Transportation CRUD (using master_transportation_type_id: 1 [Pesawat])
  const createTransRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/transportations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      master_transportation_type_id: 1,
      departure: "Jakarta (CGK)",
      destination: "Denpasar (DPS)",
      departure_time: "2026-12-10 06:00:00",
      arrival_time: "2026-12-10 08:50:00",
      provider: "Garuda Indonesia",
      description: "Terminal 3",
    }),
  });
  const createTransData = await createTransRes.json();
  const transId = createTransData.data?.id;
  record(
    "Trip Components",
    "POST /api/trips/:id/transportations creates transportation",
    createTransRes.status === 201 && !!transId,
    `Status ${createTransRes.status}, transId: ${transId}`
  );

  const getTransRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/transportations/${transId}`, {
    headers: { Cookie: userCookie },
  });
  record(
    "Trip Components",
    "GET /api/trips/:id/transportations/:id returns detail",
    getTransRes.status === 200,
    `Status ${getTransRes.status}`
  );

  const updateTransRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/transportations/${transId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      description: "Terminal 3 Gate 12",
    }),
  });
  record(
    "Trip Components",
    "PATCH /api/trips/:id/transportations/:id updates transportation",
    updateTransRes.status === 200,
    `Status ${updateTransRes.status}`
  );

  // 3.3 Budget Category CRUD (using master_budget_category_id: 1 [Akomodasi])
  const createCatRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/budget-categories`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      master_budget_category_id: 1,
      allocated_amount: 2000000,
      notes: "Budget hotel dan penginapan",
    }),
  });
  const createCatData = await createCatRes.json();
  const catId = createCatData.data?.id;
  record(
    "Trip Components",
    "POST /api/trips/:id/budget-categories creates category",
    createCatRes.status === 201 && !!catId,
    `Status ${createCatRes.status}, catId: ${catId}`
  );

  const getBudgetSummaryRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/budget-summary`, {
    headers: { Cookie: userCookie },
  });
  const getBudgetSummaryData = await getBudgetSummaryRes.json();
  record(
    "Trip Components",
    "GET /api/trips/:id/budget-summary returns summary",
    getBudgetSummaryRes.status === 200 && Array.isArray(getBudgetSummaryData.data?.categories),
    `Status ${getBudgetSummaryRes.status}, categories: ${getBudgetSummaryData.data?.categories?.length}`
  );

  // 3.4 Expense CRUD
  const createExpRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      budget_category_id: catId,
      amount: 150000,
      description: "Deposit Akomodasi Hotel",
      expense_date: "2026-12-10",
    }),
  });
  const createExpData = await createExpRes.json();
  const expId = createExpData.data?.id;
  record(
    "Trip Components",
    "POST /api/trips/:id/expenses creates expense",
    createExpRes.status === 201 && !!expId,
    `Status ${createExpRes.status}, expId: ${expId}`
  );

  const updateExpRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/expenses/${expId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      amount: 175000,
      description: "Deposit Akomodasi Hotel + Biaya Tambahan",
    }),
  });
  record(
    "Trip Components",
    "PATCH /api/trips/:id/expenses/:id updates expense",
    updateExpRes.status === 200,
    `Status ${updateExpRes.status}`
  );

  // 3.5 Checklist CRUD
  const createChkRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/checklists`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      item: "Bawa Sunscreen SPF 50",
      is_completed: false,
    }),
  });
  const createChkData = await createChkRes.json();
  const chkId = createChkData.data?.id;
  record(
    "Trip Components",
    "POST /api/trips/:id/checklists creates checklist item",
    createChkRes.status === 201 && !!chkId,
    `Status ${createChkRes.status}, chkId: ${chkId}`
  );

  const updateChkRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/checklists/${chkId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      isCompleted: true,
    }),
  });
  record(
    "Trip Components",
    "PATCH /api/trips/:id/checklists/:id toggles checklist completion",
    updateChkRes.status === 200,
    `Status ${updateChkRes.status}`
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. MEMBER PORTAL WORKFLOW
  // ─────────────────────────────────────────────────────────────────────────────
  console.log("\n--- 4. MEMBER PORTAL SUITE ---");

  // 4.1 Trip Admin adds a member to the trip
  const addMemberRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}/members`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: userCookie },
    body: JSON.stringify({
      name: "Budi Traveler Member",
      email: `budi_member_${timestamp}@example.com`,
      role: "traveler",
    }),
  });
  const addMemberData = await addMemberRes.json();
  memberId = addMemberData.data?.id;
  memberCode = addMemberData.data?.member_code;
  record(
    "Member Portal",
    "POST /api/trips/:id/members adds participant & generates unique member code",
    addMemberRes.status === 201 && !!memberCode,
    `Status ${addMemberRes.status}, code: ${memberCode}`
  );

  // 4.2 Member authenticates using member code
  const memberAuthRes = await fetch(`${WEB_BASE}/api/member/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: memberCode }),
  });
  const memberAuthData = await memberAuthRes.json();
  const rawMemberCookie = memberAuthRes.headers.get("set-cookie") || "";
  memberCookie = rawMemberCookie.split(";")[0];
  memberToken = memberAuthData.token;
  record(
    "Member Portal",
    "POST /api/member/auth authenticates member with valid code",
    memberAuthRes.status === 200 && memberAuthData.status === "success" && !!memberToken,
    `Status ${memberAuthRes.status}, member: ${memberAuthData.member?.name}`
  );

  // 4.3 Member views trip details
  const memberTripRes = await fetch(`${WEB_BASE}/api/member/trip`, {
    headers: {
      Cookie: memberCookie,
      "X-Member-Token": memberToken,
    },
  });
  const memberTripData = await memberTripRes.json();
  record(
    "Member Portal",
    "GET /api/member/trip returns trip details for traveler",
    memberTripRes.status === 200 && memberTripData.data?.trip?.trip_name === "Updated Bali Holiday E2E",
    `Status ${memberTripRes.status}, trip: ${memberTripData.data?.trip?.trip_name}`
  );

  // 4.4 Member views budget summary (directly via Elysia backend API endpoint)
  const memberBudgetRes = await fetch(`${API_BASE}/member/budget-summary`, {
    headers: {
      "X-Member-Token": memberToken,
    },
  });
  const memberBudgetData = await memberBudgetRes.json();
  record(
    "Member Portal",
    "GET /member/budget-summary returns member budget view",
    memberBudgetRes.status === 200 && memberBudgetData.status === "success",
    `Status ${memberBudgetRes.status}`
  );

  // 4.5 Member creates personal expense
  const memberExpRes = await fetch(`${WEB_BASE}/api/member/expenses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: memberCookie,
      "X-Member-Token": memberToken,
    },
    body: JSON.stringify({
      budget_category_id: catId,
      amount: 45000,
      description: "Kopi Kenangan Rest Area",
      expense_date: "2026-12-10",
    }),
  });
  const memberExpData = await memberExpRes.json();
  const memberExpId = memberExpData.data?.id;
  record(
    "Member Portal",
    "POST /api/member/expenses creates member personal expense",
    memberExpRes.status === 201 && !!memberExpId,
    `Status ${memberExpRes.status}, memberExpId: ${memberExpId}`
  );

  // 4.6 Member views checklists
  const memberChkRes = await fetch(`${WEB_BASE}/api/member/checklists`, {
    headers: {
      Cookie: memberCookie,
      "X-Member-Token": memberToken,
    },
  });
  const memberChkData = await memberChkRes.json();
  record(
    "Member Portal",
    "GET /api/member/checklists lists accessible checklists",
    memberChkRes.status === 200 && Array.isArray(memberChkData.data?.items),
    `Status ${memberChkRes.status}, items: ${memberChkData.data?.items?.length}`
  );

  // 4.7 Member logout
  const memberLogoutRes = await fetch(`${WEB_BASE}/api/member/logout`, {
    method: "POST",
    headers: {
      Cookie: memberCookie,
      "X-Member-Token": memberToken,
    },
  });
  record(
    "Member Portal",
    "POST /api/member/logout invalidates member session",
    memberLogoutRes.status === 200,
    `Status ${memberLogoutRes.status}`
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. SUPER ADMIN WORKFLOW
  // ─────────────────────────────────────────────────────────────────────────────
  console.log("\n--- 5. SUPER ADMIN SUITE ---");

  // Create app_admin user directly in DB
  const bcrypt = await import("../apps/api/node_modules/bcryptjs");
  const hashedAdminPass = bcrypt.hashSync(adminUser.password, 10);
  const [createdAdmin] = await sql`
    INSERT INTO users (name, email, password, role, created_at, updated_at)
    VALUES (${adminUser.name}, ${adminUser.email}, ${hashedAdminPass}, 'app_admin', NOW(), NOW())
    RETURNING id, email, role
  `;
  adminUserId = createdAdmin.id;

  // Login Super Admin
  const adminLoginRes = await fetch(`${WEB_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: adminUser.email, password: adminUser.password }),
  });
  const adminLoginData = await adminLoginRes.json();
  adminCookie = (adminLoginRes.headers.get("set-cookie") || "").split(";")[0];
  adminToken = adminLoginData.token || (adminCookie.includes("=") ? adminCookie.split("=")[1] : "");
  record(
    "Super Admin",
    "Login as Super Admin (role: app_admin)",
    adminLoginRes.status === 200 && adminLoginData.user?.role === "app_admin",
    `Status ${adminLoginRes.status}, role: ${adminLoginData.user?.role}`
  );

  // 5.1 Overview
  const adminOverviewRes = await fetch(`${WEB_BASE}/api/admin/overview`, {
    headers: { Cookie: adminCookie },
  });
  const adminOverviewData = await adminOverviewRes.json();
  record(
    "Super Admin",
    "GET /api/admin/overview returns dashboard metrics",
    adminOverviewRes.status === 200 && typeof adminOverviewData.data?.metrics?.totalUsers === "number",
    `Status ${adminOverviewRes.status}, users: ${adminOverviewData.data?.metrics?.totalUsers}, trips: ${adminOverviewData.data?.metrics?.totalTrips}`
  );

  // 5.2 Users List
  const adminUsersRes = await fetch(`${WEB_BASE}/api/admin/users`, {
    headers: { Cookie: adminCookie },
  });
  const adminUsersData = await adminUsersRes.json();
  record(
    "Super Admin",
    "GET /api/admin/users lists all users",
    adminUsersRes.status === 200 && Array.isArray(adminUsersData.data),
    `Status ${adminUsersRes.status}, count: ${adminUsersData.data?.length}`
  );

  // 5.3 Trips Monitoring
  const adminTripsRes = await fetch(`${WEB_BASE}/api/admin/trips`, {
    headers: { Cookie: adminCookie },
  });
  const adminTripsData = await adminTripsRes.json();
  record(
    "Super Admin",
    "GET /api/admin/trips lists all monitored trips",
    adminTripsRes.status === 200 && Array.isArray(adminTripsData.data),
    `Status ${adminTripsRes.status}, count: ${adminTripsData.data?.length}`
  );

  const adminTripDetailRes = await fetch(`${WEB_BASE}/api/admin/trips/${testTripId}`, {
    headers: { Cookie: adminCookie },
  });
  const adminTripDetailData = await adminTripDetailRes.json().catch(() => ({}));
  record(
    "Super Admin",
    "GET /api/admin/trips/:id returns monitored trip detail",
    adminTripDetailRes.status === 200 && adminTripDetailData.status === "success",
    `Status ${adminTripDetailRes.status}, data: ${JSON.stringify(adminTripDetailData).slice(0, 80)}`
  );

  // 5.4 Master Data CRUD
  const adminMasterCatsRes = await fetch(`${WEB_BASE}/api/admin/master/budget-categories`, {
    headers: { Cookie: adminCookie },
  });
  record(
    "Super Admin",
    "GET /api/admin/master/budget-categories lists master categories",
    adminMasterCatsRes.status === 200,
    `Status ${adminMasterCatsRes.status}`
  );

  const createMasterCatRes = await fetch(`${WEB_BASE}/api/admin/master/budget-categories`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      name: `Kategori Test Runtime ${timestamp}`,
      description: "Temporary category for runtime verification",
      sort_order: 99,
      is_active: true,
    }),
  });
  const createMasterCatData = await createMasterCatRes.json();
  const masterCatId = createMasterCatData.data?.id;
  record(
    "Super Admin",
    "POST /api/admin/master/budget-categories creates master category",
    createMasterCatRes.status === 201 && !!masterCatId,
    `Status ${createMasterCatRes.status}, id: ${masterCatId}`
  );

  const delMasterCatRes = await fetch(`${WEB_BASE}/api/admin/master/budget-categories/${masterCatId}`, {
    method: "DELETE",
    headers: { Cookie: adminCookie },
  });
  record(
    "Super Admin",
    "DELETE /api/admin/master/budget-categories/:id removes test category",
    delMasterCatRes.status === 200,
    `Status ${delMasterCatRes.status}`
  );

  // 5.5 Activity Logs
  const adminLogsRes = await fetch(`${WEB_BASE}/api/admin/activity-logs`, {
    headers: { Cookie: adminCookie },
  });
  const adminLogsData = await adminLogsRes.json();
  record(
    "Super Admin",
    "GET /api/admin/activity-logs returns audit log trail",
    adminLogsRes.status === 200 && Array.isArray(adminLogsData.data),
    `Status ${adminLogsRes.status}, logs count: ${adminLogsData.data?.length}`
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. USER BLOCK / UNBLOCK & CACHE CONSISTENCY WORKFLOW
  // ─────────────────────────────────────────────────────────────────────────────
  console.log("\n--- 6. USER BLOCK / UNBLOCK & CACHE CONSISTENCY SUITE ---");

  // 6.1 Register dedicated target user
  const regTargetRes = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(blockTargetUser),
  });
  const regTargetData = await regTargetRes.json();
  const targetUserId = regTargetData.user?.id;

  // Login target user to establish active session
  const targetLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: blockTargetUser.email, password: blockTargetUser.password }),
  });
  const targetLoginData = await targetLoginRes.json();
  const targetToken = targetLoginData.token;

  // Verify session works before block
  const preCheckRes = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${targetToken}` },
  });
  record(
    "Block / Unblock",
    "Target user session active before block",
    preCheckRes.status === 200,
    `Status ${preCheckRes.status}`
  );

  // 6.2 Super Admin blocks target user
  const blockRes = await fetch(`${WEB_BASE}/api/admin/users/${targetUserId}/block`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
  });
  const blockData = await blockRes.json();
  record(
    "Block / Unblock",
    "Super Admin blocks target user via POST /api/admin/users/:id/block",
    blockRes.status === 200 && blockData.status === "success",
    `Status ${blockRes.status}, msg: ${blockData.message}`
  );

  // 6.3 Verify old session is rejected IMMEDIATELY (in-memory blockedUserIds check)
  const postBlockSessionRes = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${targetToken}` },
  });
  record(
    "Block / Unblock",
    "Old session rejected immediately with 401/403 after block",
    postBlockSessionRes.status === 401 || postBlockSessionRes.status === 403,
    `Status ${postBlockSessionRes.status}`
  );

  // 6.4 Verify login for blocked user is rejected
  const blockedLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: blockTargetUser.email, password: blockTargetUser.password }),
  });
  const blockedLoginData = await blockedLoginRes.json();
  record(
    "Block / Unblock",
    "Login attempt by blocked user is rejected with 403 Forbidden",
    blockedLoginRes.status === 403 && blockedLoginData.message.includes("dinonaktifkan"),
    `Status ${blockedLoginRes.status}, msg: ${blockedLoginData.message}`
  );

  // 6.5 Super Admin unblocks user
  const unblockRes = await fetch(`${WEB_BASE}/api/admin/users/${targetUserId}/unblock`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
  });
  const unblockData = await unblockRes.json();
  record(
    "Block / Unblock",
    "Super Admin unblocks user via POST /api/admin/users/:id/unblock",
    unblockRes.status === 200 && unblockData.status === "success",
    `Status ${unblockRes.status}, msg: ${unblockData.message}`
  );

  // 6.6 Verify user can log in again
  const restoredLoginRes = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: blockTargetUser.email, password: blockTargetUser.password }),
  });
  const restoredLoginData = await restoredLoginRes.json();
  const restoredToken = restoredLoginData.token;
  record(
    "Block / Unblock",
    "Unblocked user successfully logs in & receives new session token",
    restoredLoginRes.status === 200 && !!restoredToken,
    `Status ${restoredLoginRes.status}`
  );

  // Verify restored session works
  const restoredSessionRes = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${restoredToken}` },
  });
  record(
    "Block / Unblock",
    "Restored session allows authenticated requests to /auth/me",
    restoredSessionRes.status === 200,
    `Status ${restoredSessionRes.status}`
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. REAL CHROME BROWSER INSPECTION (CDP)
  // ─────────────────────────────────────────────────────────────────────────────
  try {
    const chromeReport = await runChromeBrowserVerification(adminToken);
    record(
      "Chrome Browser Runtime",
      "Chrome headless loads /login properly with form inputs",
      chromeReport.hasLoginForm === true,
      `Browser: ${chromeReport.chromeVersion}`
    );
    record(
      "Chrome Browser Runtime",
      "Chrome headless loads /admin with authenticated session",
      chromeReport.hasAdminDashboard === true,
      `Exceptions: ${chromeReport.jsExceptionsCount}`
    );
    record(
      "Chrome Browser Runtime",
      "Zero uncaught JavaScript runtime exceptions in Chrome",
      chromeReport.jsExceptionsCount === 0,
      `Exceptions count: ${chromeReport.jsExceptionsCount}`
    );
    record(
      "Chrome Browser Runtime",
      "Zero HTTP 4xx/5xx network errors during page loads in Chrome",
      chromeReport.networkErrorsCount === 0,
      `Network errors: ${chromeReport.networkErrorsCount}`
    );
  } catch (chromeErr: any) {
    console.error("Chrome verification failed:", chromeErr.message);
    record("Chrome Browser Runtime", "Chrome headless verification", false, chromeErr.message);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 8. SAFE CLEANUP OF TEST ARTIFACTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log("\n--- CLEANUP ---");

  // Delete test trip (cascades itineraries, transportations, budgets, expenses, checklists, members)
  if (testTripId) {
    const delTripRes = await fetch(`${WEB_BASE}/api/trips/${testTripId}`, {
      method: "DELETE",
      headers: { Cookie: userCookie },
    });
    record(
      "Trip Management",
      "DELETE /api/trips/:id deletes test trip safely",
      delTripRes.status === 200,
      `Status ${delTripRes.status}`
    );
  }

  // Cleanup test users from database
  if (userId) await sql`DELETE FROM users WHERE id = ${userId}`;
  if (adminUserId) await sql`DELETE FROM users WHERE id = ${adminUserId}`;
  if (targetUserId) await sql`DELETE FROM users WHERE id = ${targetUserId}`;

  await sql.end();

  const total = results.length;
  const passed = results.filter(r => r.status === "PASS").length;
  const failed = results.filter(r => r.status === "FAIL").length;
  console.log(`\n=================================================================`);
  console.log(`   WORKFLOW VERIFICATION SUMMARY: Total ${total} | Passed ${passed} | Failed ${failed}`);
  console.log(`=================================================================\n`);
}

runRuntimeVerification().catch(err => {
  console.error("Workflow Verification crashed:", err);
  process.exit(1);
});
