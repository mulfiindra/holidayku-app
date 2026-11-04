import { Elysia } from "elysia";
import { requireAppAdmin } from "../../shared/auth";
import { blockUserSchema, updateSettingsSchema } from "./schema";
import {
  getAdminOverview,
  getAdminUsers,
  blockUser,
  unblockUser,
  getAdminSettings,
  updateAdminSettings,
  getAdminTrips,
  getAdminTripDetail,
  getAdminActivityLogs,
} from "./service";

export const adminRoutes = new Elysia()
  // ── APPLICATION ADMIN ENDPOINTS (Role: app_admin Only) ─────────────────────

  // GET /admin/overview - Application KPI metrics & recent activity
  .get("/admin/overview", async ({ headers, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await getAdminOverview();
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
    };
  })

  // GET /admin/users - Manajemen Pengguna (paginated, search, filter)
  .get("/admin/users", async ({ headers, query, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await getAdminUsers(query);
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
      pagination: result.pagination,
    };
  })

  // POST /admin/users/:id/block - Blokir akun pengguna (Super Admin only)
  .post(
    "/admin/users/:id/block",
    async ({ headers, params: { id }, body, set }) => {
      const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
      if (!adminSession) {
        return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
      }

      const reason = (body as any)?.reason;
      const result = await blockUser(id, adminSession.userId, adminSession.email, reason);
      set.status = result.status;

      if (!result.success) {
        return { status: "error", message: result.message };
      }

      return {
        status: "success",
        message: result.message,
        data: result.data,
      };
    },
    {
      body: blockUserSchema,
    }
  )

  // POST /admin/users/:id/unblock - Buka blokir akun pengguna (Super Admin only)
  .post("/admin/users/:id/unblock", async ({ headers, params: { id }, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await unblockUser(id, adminSession.userId, adminSession.email);
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      message: result.message,
      data: result.data,
    };
  })

  // ── Data Master: App Settings ───────────────────────────────────────────────

  // GET /admin/settings - Get application settings
  .get("/admin/settings", async ({ headers, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await getAdminSettings();
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
    };
  })

  // PUT /admin/settings - Update application settings
  .put(
    "/admin/settings",
    async ({ headers, body, set }) => {
      const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
      if (!adminSession) {
        return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
      }

      const payload = (body as Record<string, any>) || {};
      const result = await updateAdminSettings(adminSession.userId, adminSession.email, payload.settings);
      set.status = result.status;

      if (!result.success) {
        return { status: "error", message: result.message };
      }

      return {
        status: "success",
        message: result.message,
        data: result.data,
      };
    },
    {
      body: updateSettingsSchema,
    }
  )

  // ── Monitoring Trip (STRICTLY READ-ONLY) ───────────────────────────────────

  // GET /admin/trips - List all trips across all users for monitoring
  .get("/admin/trips", async ({ headers, query, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await getAdminTrips(query);
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
      pagination: result.pagination,
    };
  })

  // GET /admin/trips/:id - Read-only trip details for monitoring
  .get("/admin/trips/:id", async ({ headers, params: { id }, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await getAdminTripDetail(id);
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
    };
  })

  // ── Log Aktivitas (Audit Log) ──────────────────────────────────────────────

  // GET /admin/activity-logs - List audit logs (paginated, filters)
  .get("/admin/activity-logs", async ({ headers, query, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await getAdminActivityLogs(query);
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
      pagination: result.pagination,
    };
  });
