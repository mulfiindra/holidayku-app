import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";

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
import { startActivityLogCleanupScheduler } from "./shared/activity-log";

// ── Elysia App Setup ─────────────────────────────────────────────────────────
const app = new Elysia()
  .use(
    cors({
      origin: [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/,
      ],
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "Cookie", "X-Member-Token"],
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    })
  )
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
  .listen(3001);

startActivityLogCleanupScheduler();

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
export {
  logActivity,
  cleanupExpiredActivityLogs,
  startActivityLogCleanupScheduler,
} from "./shared/activity-log";
export { isProduction, UPLOAD_DIR, ACTIVITY_LOG_RETENTION_DAYS } from "./config/env";
