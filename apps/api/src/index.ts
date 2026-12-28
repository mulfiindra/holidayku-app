import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { ALLOWED_ORIGINS, PORT, isProduction } from "./config/env";

// Modules
import { systemRoutes } from "./modules/system/routes";
import { authRoutes } from "./modules/auth/routes";
import { userRoutes } from "./modules/users/routes";
import { tripRoutes } from "./modules/trips/routes";
import { memberRoutes } from "./modules/members/routes";
import { itineraryRoutes } from "./modules/itineraries/routes";
import { transportationRoutes } from "./modules/transportations/routes";
import { budgetRoutes } from "./modules/budgets/routes";
import { expenseRoutes } from "./modules/expenses/routes";
import { checklistRoutes } from "./modules/checklists/routes";
import { memberPortalRoutes } from "./modules/member-portal/routes";
import { masterDataRoutes } from "./modules/master-data/routes";
import { adminRoutes } from "./modules/admin/routes";

// ── Elysia App Setup ─────────────────────────────────────────────────────────
const app = new Elysia()
  .use(
    cors({
      origin: ALLOWED_ORIGINS,
      credentials: true,
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "Cookie",
        "X-Member-Token",
        "X-Trip-Id",
        "X-Holidayku-Trip-Id",
      ],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    })
  )
  .onError(({ code, error, set }) => {
    if (code === "NOT_FOUND") {
      set.status = 404;
      return {
        status: "error",
        message: "Endpoint tidak ditemukan.",
      };
    }

    if (code === "VALIDATION") {
      set.status = 400;
      return {
        status: "error",
        message: "Data permintaan tidak valid.",
      };
    }

    if (code === "PARSE") {
      set.status = 400;
      return {
        status: "error",
        message: "Format body permintaan tidak valid.",
      };
    }

    console.error("[API Unhandled Error]", code, error);
    set.status = 500;
    return {
      status: "error",
      message: isProduction
        ? "Terjadi kesalahan internal pada server."
        : "Terjadi kesalahan internal pada server.",
    };
  })
  .use(systemRoutes)
  .use(authRoutes)
  .use(userRoutes)
  .use(tripRoutes)
  .use(memberRoutes)
  .use(itineraryRoutes)
  .use(transportationRoutes)
  .use(budgetRoutes)
  .use(expenseRoutes)
  .use(checklistRoutes)
  .use(memberPortalRoutes)
  .use(masterDataRoutes)
  .use(adminRoutes)
  .listen(PORT);

console.log(`Elysia running on port ${app.server?.port}`);

export default app;

// Re-exports for backward compatibility
export { sql } from "./config/database";
export {
  createSession,
  getSession,
  destroySession,
  revokeAllSessions,
  revokeOtherSessions,
  extractToken,
  requireAppAdmin,
  createMemberSession,
  getMemberSession,
  destroyMemberSession,
  extractMemberToken,
  resolveParticipantSession,
  generateUniqueMemberCode,
  sessions,
  memberSessions,
  blockedUserIds,
} from "./shared/auth";
export { logActivity } from "./shared/activity-log";
export { isProduction, UPLOAD_DIR, PORT, ALLOWED_ORIGINS, isSecureRequest } from "./config/env";
