import { Elysia } from "elysia";
import { resolveParticipantSession } from "../../shared/auth";
import {
  memberAuthSchema,
  memberCreateChecklistSchema,
  memberUpdateChecklistSchema,
  memberExpenseSchema,
  memberUpdateExpenseSchema,
} from "./schema";
import {
  authenticateMember,
  getMemberTripDetails,
  getMemberBudgetSummary,
  getMemberChecklists,
  addMemberChecklist,
  updateMemberChecklist,
  deleteMemberChecklist,
  getMemberExpenses,
  createMemberExpense,
  updateMemberExpense,
  deleteMemberExpense,
  logoutMember,
} from "./service";

export const memberPortalRoutes = new Elysia()
  // POST /member/auth - Validate individual member access code and issue session
  .post(
    "/member/auth",
    async ({ body, headers, set }) => {
      const payload = (body as Record<string, any>) || {};
      const result = await authenticateMember(
        payload.code,
        headers as Record<string, string | undefined>
      );
      set.status = result.status;

      if (!result.success) {
        return {
          status: "error",
          message: result.message,
        };
      }

      set.headers["Set-Cookie"] = result.cookieHeader;

      return {
        status: "success",
        message: result.message,
        token: result.token,
        member: result.member,
        trip: result.trip,
      };
    },
    {
      body: memberAuthSchema,
    }
  )

  // GET /member/trip - Member trip details
  .get("/member/trip", async ({ headers, query, set }) => {
    const tripIdParam = (headers["x-trip-id"] ||
      headers["x-holidayku-trip-id"] ||
      (query as any)?.trip_id ||
      (query as any)?.tripId) as string | undefined;

    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);
    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    const result = await getMemberTripDetails(session);
    set.status = result.status;

    if (!result.success) {
      return {
        status: "error",
        message: result.message,
      };
    }

    return {
      status: "success",
      ...result.data,
      data: result.data,
    };
  })

  // GET /member/budget-summary - Member personal budget summary and category breakdown
  .get("/member/budget-summary", async ({ headers, query, set }) => {
    const tripIdParam = (headers["x-trip-id"] ||
      headers["x-holidayku-trip-id"] ||
      (query as any)?.trip_id ||
      (query as any)?.tripId) as string | undefined;

    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);
    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    const result = await getMemberBudgetSummary(session);
    set.status = result.status;

    if (!result.success) {
      return {
        status: "error",
        message: result.message,
      };
    }

    return {
      status: "success",
      data: result.data,
    };
  })

  // GET /member/checklists - Get unified checklist (trip requirements & member personal items)
  .get("/member/checklists", async ({ headers, query, set }) => {
    const q = (query as Record<string, string | undefined>) || {};
    const tripIdParam = q.trip_id || q.tripId;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi peserta tidak valid atau telah berakhir. Silakan masukkan kode akses kembali.",
      };
    }

    const result = await getMemberChecklists(session);
    set.status = result.status;

    if (!result.success) {
      return {
        status: "error",
        message: result.message,
      };
    }

    return {
      status: "success",
      items: result.items,
      summary: result.summary,
      admin_checklists: result.admin_checklists,
      personal_checklists: result.personal_checklists,
    };
  })

  // POST /member/checklists - Add personal checklist item (strictly max 5 with row lock)
  .post(
    "/member/checklists",
    async ({ headers, query, body, set }) => {
      const q = (query as Record<string, string | undefined>) || {};
      const tripIdParam =
        q.trip_id || q.tripId || (body as Record<string, any>)?.trip_id || (body as Record<string, any>)?.tripId;
      const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi peserta tidak valid atau telah berakhir. Silakan masukkan kode akses kembali.",
        };
      }

      const result = await addMemberChecklist(session, (body as Record<string, any>) || {});
      set.status = result.status;

      if (!result.success) {
        return {
          status: "error",
          message: result.message,
        };
      }

      return {
        status: "success",
        message: result.message,
        data: result.data,
      };
    },
    {
      body: memberCreateChecklistSchema,
    }
  )

  // PATCH /member/checklists/:checklistId - Toggle status or update checklist item
  .patch(
    "/member/checklists/:checklistId",
    async ({ params: { checklistId }, headers, query, body, set }) => {
      const q = (query as Record<string, string | undefined>) || {};
      const tripIdParam =
        q.trip_id || q.tripId || (body as Record<string, any>)?.trip_id || (body as Record<string, any>)?.tripId;
      const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi peserta tidak valid atau telah berakhir. Silakan masukkan kode akses kembali.",
        };
      }

      const result = await updateMemberChecklist(session, checklistId, (body as Record<string, any>) || {});
      set.status = result.status;

      if (!result.success) {
        return {
          status: "error",
          message: result.message,
        };
      }

      return {
        status: "success",
        message: result.message,
        data: result.data,
      };
    },
    {
      body: memberUpdateChecklistSchema,
    }
  )

  // DELETE /member/checklists/:checklistId - Delete personal checklist item
  .delete("/member/checklists/:checklistId", async ({ params: { checklistId }, headers, query, set }) => {
    const q = (query as Record<string, string | undefined>) || {};
    const tripIdParam = q.trip_id || q.tripId;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi peserta tidak valid atau telah berakhir. Silakan masukkan kode akses kembali.",
      };
    }

    const result = await deleteMemberChecklist(session, checklistId);
    set.status = result.status;

    if (!result.success) {
      return {
        status: "error",
        message: result.message,
      };
    }

    return {
      status: "success",
      message: result.message,
    };
  })

  // GET /member/expenses - Member only sees their own personal expenses
  .get("/member/expenses", async ({ headers, query, set }) => {
    const tripIdParam = (headers["x-trip-id"] ||
      headers["x-holidayku-trip-id"] ||
      (query as any)?.trip_id ||
      (query as any)?.tripId) as string | undefined;

    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);
    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    const result = await getMemberExpenses(session);
    set.status = result.status;

    if (!result.success) {
      return {
        status: "error",
        message: result.message,
      };
    }

    return {
      status: "success",
      count: result.count,
      summary: result.summary,
      data: result.data,
    };
  })

  // POST /member/expenses - Record a personal expense
  .post(
    "/member/expenses",
    async ({ headers, query, body, set }) => {
      const payload = (body as Record<string, any>) || {};
      const tripIdParam = (headers["x-trip-id"] ||
        headers["x-holidayku-trip-id"] ||
        (query as any)?.trip_id ||
        (query as any)?.tripId ||
        payload.trip_id ||
        payload.tripId) as string | undefined;

      const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);
      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
        };
      }

      const result = await createMemberExpense(session, payload);
      set.status = result.status;

      if (!result.success) {
        return {
          status: "error",
          message: result.message,
        };
      }

      return {
        status: "success",
        message: result.message,
        data: result.data,
      };
    },
    {
      body: memberExpenseSchema,
    }
  )

  // PATCH /member/expenses/:expenseId - Update own personal expense
  .patch(
    "/member/expenses/:expenseId",
    async ({ params: { expenseId }, headers, query, body, set }) => {
      const payload = (body as Record<string, any>) || {};
      const tripIdParam = (headers["x-trip-id"] ||
        headers["x-holidayku-trip-id"] ||
        (query as any)?.trip_id ||
        (query as any)?.tripId ||
        payload.trip_id ||
        payload.tripId) as string | undefined;

      const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);
      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
        };
      }

      const result = await updateMemberExpense(session, expenseId, payload);
      set.status = result.status;

      if (!result.success) {
        return {
          status: "error",
          message: result.message,
        };
      }

      return {
        status: "success",
        message: result.message,
        data: result.data,
      };
    },
    {
      body: memberUpdateExpenseSchema,
    }
  )

  // DELETE /member/expenses/:expenseId - Delete personal expense
  .delete("/member/expenses/:expenseId", async ({ params: { expenseId }, headers, query, set }) => {
    const tripIdParam = (headers["x-trip-id"] ||
      headers["x-holidayku-trip-id"] ||
      (query as any)?.trip_id ||
      (query as any)?.tripId) as string | undefined;

    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);
    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    const result = await deleteMemberExpense(session, expenseId);
    set.status = result.status;

    if (!result.success) {
      return {
        status: "error",
        message: result.message,
      };
    }

    return {
      status: "success",
      message: result.message,
    };
  })

  // POST /member/logout - Invalidate member session and clear cookie
  .post("/member/logout", ({ headers, set }) => {
    const result = logoutMember(headers as Record<string, string | undefined>);
    set.status = result.status;
    set.headers["Set-Cookie"] = result.cookieHeader;

    return {
      status: "success",
      message: result.message,
    };
  });
