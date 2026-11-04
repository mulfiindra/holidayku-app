import { Elysia } from "elysia";
import { extractToken, getSession } from "../../shared/auth";
import { createBudgetCategorySchema, updateBudgetCategorySchema } from "./schema";
import {
  listTripBudgetCategories,
  createTripBudgetCategory,
  getTripBudgetCategory,
  updateTripBudgetCategory,
  deleteTripBudgetCategory,
  getTripBudgetSummary,
} from "./service";

export const budgetRoutes = new Elysia()
  // GET /trips/:id/budget-categories - List categories for trip (owner only)
  .get("/trips/:id/budget-categories", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await listTripBudgetCategories(tripId, session.userId);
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

  // POST /trips/:id/budget-categories - Create budget category (owner only)
  .post(
    "/trips/:id/budget-categories",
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

      const result = await createTripBudgetCategory(tripId, session.userId, (body as Record<string, any>) || {});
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
      body: createBudgetCategorySchema,
    }
  )

  // GET /trips/:id/budget-categories/:categoryId - Detail category (owner only)
  .get("/trips/:id/budget-categories/:categoryId", async ({ params: { id: tripId, categoryId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getTripBudgetCategory(tripId, categoryId, session.userId);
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

  // PATCH /trips/:id/budget-categories/:categoryId - Update category (owner only)
  .patch(
    "/trips/:id/budget-categories/:categoryId",
    async ({ params: { id: tripId, categoryId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await updateTripBudgetCategory(
        tripId,
        categoryId,
        session.userId,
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
      body: updateBudgetCategorySchema,
    }
  )

  // DELETE /trips/:id/budget-categories/:categoryId - Delete category (owner only)
  .delete("/trips/:id/budget-categories/:categoryId", async ({ params: { id: tripId, categoryId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await deleteTripBudgetCategory(tripId, categoryId, session.userId);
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

  // GET /trips/:id/budget-summary - Budget summary
  .get("/trips/:id/budget-summary", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getTripBudgetSummary(tripId, session.userId);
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
  });
