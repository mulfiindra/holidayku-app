import { Elysia } from "elysia";
import {
  extractToken,
  getSession,
  requireAppAdmin,
} from "../../shared/auth";
import {
  createMasterBudgetCategorySchema,
  updateMasterBudgetCategorySchema,
  createMasterTransportationTypeSchema,
  updateMasterTransportationTypeSchema,
} from "./schema";
import {
  getActiveMasterTransportationTypes,
  getActiveMasterBudgetCategories,
  getAdminMasterBudgetCategories,
  createAdminMasterBudgetCategory,
  updateAdminMasterBudgetCategory,
  deleteAdminMasterBudgetCategory,
  getAdminMasterTransportationTypes,
  createAdminMasterTransportationType,
  updateAdminMasterTransportationType,
  deleteAdminMasterTransportationType,
} from "./service";

export const masterDataRoutes = new Elysia()
  // ── Master Data: User-Facing / Trip Form Endpoints ─────────────────────────

  // GET /master/transportation-types - List active master transportation types (authenticated)
  .get("/master/transportation-types", async ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);
    if (!session) {
      set.status = 401;
      return { status: "error", message: "Sesi tidak valid atau telah berakhir. Silakan login kembali." };
    }

    const result = await getActiveMasterTransportationTypes();
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
    };
  })

  // GET /master/budget-categories - List active master budget categories (authenticated)
  .get("/master/budget-categories", async ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);
    if (!session) {
      set.status = 401;
      return { status: "error", message: "Sesi tidak valid atau telah berakhir. Silakan login kembali." };
    }

    const result = await getActiveMasterBudgetCategories();
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
    };
  })

  // ── Data Master: Budget Categories ──────────────────────────────────────────

  // GET /admin/master/budget-categories - List master budget categories with usage count
  .get("/admin/master/budget-categories", async ({ headers, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await getAdminMasterBudgetCategories();
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
    };
  })

  // POST /admin/master/budget-categories - Create master budget category
  .post(
    "/admin/master/budget-categories",
    async ({ headers, body, set }) => {
      const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
      if (!adminSession) {
        return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
      }

      const result = await createAdminMasterBudgetCategory(
        adminSession.userId,
        adminSession.email,
        (body as Record<string, any>) || {}
      );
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
      body: createMasterBudgetCategorySchema,
    }
  )

  // PUT /admin/master/budget-categories/:id - Update master budget category
  .put(
    "/admin/master/budget-categories/:id",
    async ({ headers, params: { id }, body, set }) => {
      const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
      if (!adminSession) {
        return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
      }

      const result = await updateAdminMasterBudgetCategory(
        adminSession.userId,
        adminSession.email,
        id,
        (body as Record<string, any>) || {}
      );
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
      body: updateMasterBudgetCategorySchema,
    }
  )

  // DELETE /admin/master/budget-categories/:id - Safe deactivation / delete of master budget category
  .delete("/admin/master/budget-categories/:id", async ({ headers, params: { id }, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await deleteAdminMasterBudgetCategory(adminSession.userId, adminSession.email, id);
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      action: result.action,
      message: result.message,
    };
  })

  // ── Data Master: Transportation Types ───────────────────────────────────────

  // GET /admin/master/transportation-types - List master transportation types with usage count
  .get("/admin/master/transportation-types", async ({ headers, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await getAdminMasterTransportationTypes();
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      data: result.data,
    };
  })

  // POST /admin/master/transportation-types - Create master transportation type
  .post(
    "/admin/master/transportation-types",
    async ({ headers, body, set }) => {
      const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
      if (!adminSession) {
        return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
      }

      const result = await createAdminMasterTransportationType(
        adminSession.userId,
        adminSession.email,
        (body as Record<string, any>) || {}
      );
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
      body: createMasterTransportationTypeSchema,
    }
  )

  // PUT /admin/master/transportation-types/:id - Update master transportation type
  .put(
    "/admin/master/transportation-types/:id",
    async ({ headers, params: { id }, body, set }) => {
      const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
      if (!adminSession) {
        return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
      }

      const result = await updateAdminMasterTransportationType(
        adminSession.userId,
        adminSession.email,
        id,
        (body as Record<string, any>) || {}
      );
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
      body: updateMasterTransportationTypeSchema,
    }
  )

  // DELETE /admin/master/transportation-types/:id - Safe deactivation / delete of transportation type
  .delete("/admin/master/transportation-types/:id", async ({ headers, params: { id }, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const result = await deleteAdminMasterTransportationType(adminSession.userId, adminSession.email, id);
    set.status = result.status;

    if (!result.success) {
      return { status: "error", message: result.message };
    }

    return {
      status: "success",
      action: result.action,
      message: result.message,
    };
  });
