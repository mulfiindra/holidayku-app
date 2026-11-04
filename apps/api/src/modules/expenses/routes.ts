import { Elysia } from "elysia";
import { extractToken, getSession } from "../../shared/auth";
import { createExpenseSchema, updateExpenseSchema } from "./schema";
import {
  listTripExpenses,
  createTripExpense,
  getTripExpense,
  updateTripExpense,
  deleteTripExpense,
} from "./service";

export const expenseRoutes = new Elysia()
  // GET /trips/:id/expenses - List expenses for a trip (owner only)
  .get("/trips/:id/expenses", async ({ params: { id: tripId }, query, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const categoryFilter = query?.categoryId ? String(query.categoryId).trim() : null;
    const result = await listTripExpenses(tripId, session.userId, categoryFilter);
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
      data: result.data,
    };
  })

  // POST /trips/:id/expenses - Add an expense (owner only)
  .post(
    "/trips/:id/expenses",
    async ({ params: { id: tripId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await createTripExpense(tripId, session.userId, (body as Record<string, any>) || {});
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
      body: createExpenseSchema,
    }
  )

  // GET /trips/:id/expenses/:expenseId - Detail expense (owner only)
  .get("/trips/:id/expenses/:expenseId", async ({ params: { id: tripId, expenseId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getTripExpense(tripId, expenseId, session.userId);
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

  // PATCH /trips/:id/expenses/:expenseId - Edit personal expense (owner only)
  .patch(
    "/trips/:id/expenses/:expenseId",
    async ({ params: { id: tripId, expenseId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await updateTripExpense(
        tripId,
        expenseId,
        session.userId,
        session.name,
        (body as Record<string, any>) || {}
      );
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
      body: updateExpenseSchema,
    }
  )

  // DELETE /trips/:id/expenses/:expenseId - Delete personal expense (owner only)
  .delete("/trips/:id/expenses/:expenseId", async ({ params: { id: tripId, expenseId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await deleteTripExpense(tripId, expenseId, session.userId);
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
  });
