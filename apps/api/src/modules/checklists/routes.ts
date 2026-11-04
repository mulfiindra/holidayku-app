import { Elysia } from "elysia";
import { extractToken, getSession } from "../../shared/auth";
import { createChecklistSchema, updateChecklistSchema } from "./schema";
import {
  listTripChecklists,
  createTripChecklist,
  getTripChecklist,
  updateTripChecklist,
  deleteTripChecklist,
} from "./service";

export const checklistRoutes = new Elysia()
  // GET /trips/:id/checklists - List master checklist items for trip (owner only)
  .get("/trips/:id/checklists", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await listTripChecklists(tripId, session.userId);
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

  // POST /trips/:id/checklists - Add master checklist item (owner only)
  .post(
    "/trips/:id/checklists",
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

      const result = await createTripChecklist(tripId, session.userId, (body as Record<string, any>) || {});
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
      body: createChecklistSchema,
    }
  )

  // GET /trips/:id/checklists/:checklistId - Detail of master checklist item (owner only)
  .get("/trips/:id/checklists/:checklistId", async ({ params: { id: tripId, checklistId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getTripChecklist(tripId, checklistId, session.userId);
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

  // PATCH /trips/:id/checklists/:checklistId - Update master item name (owner only)
  .patch(
    "/trips/:id/checklists/:checklistId",
    async ({ params: { id: tripId, checklistId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await updateTripChecklist(
        tripId,
        checklistId,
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
      body: updateChecklistSchema,
    }
  )

  // DELETE /trips/:id/checklists/:checklistId - Delete master checklist item (owner only)
  .delete("/trips/:id/checklists/:checklistId", async ({ params: { id: tripId, checklistId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await deleteTripChecklist(tripId, checklistId, session.userId);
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
