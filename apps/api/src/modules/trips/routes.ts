import { Elysia } from "elysia";
import { extractToken, getSession } from "../../shared/auth";
import { createTripSchema, updateTripSchema } from "./schema";
import {
  listTripsByOwner,
  getTripSummary,
  createTrip,
  getTripDetails,
  updateTrip,
  deleteTrip,
} from "./service";

export const tripRoutes = new Elysia()
  // GET /trips - List trips owned by authenticated user
  .get("/trips", async ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await listTripsByOwner(session.userId);
    set.status = result.status;

    return {
      status: "success",
      count: result.data!.count,
      data: result.data!.trips,
    };
  })

  // GET /trips/summary - Trip statistics for dashboard
  .get("/trips/summary", async ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getTripSummary(session.userId);
    set.status = result.status;

    return {
      status: "success",
      summary: result.data,
    };
  })

  // POST /trips - Create new trip (Solo or Group)
  .post(
    "/trips",
    async ({ headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await createTrip(session.userId, session.name, body as Record<string, any>);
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
      body: createTripSchema,
    }
  )

  // GET /trips/:id - View trip details (owner only)
  .get("/trips/:id", async ({ params: { id }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getTripDetails(id, session.userId);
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

  // PATCH /trips/:id - Edit trip information (owner only)
  .patch(
    "/trips/:id",
    async ({ params: { id }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await updateTrip(id, session.userId, (body as Record<string, any>) || {});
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
      body: updateTripSchema,
    }
  )

  // DELETE /trips/:id - Permanently delete trip and cascade related records (owner only)
  .delete("/trips/:id", async ({ params: { id }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await deleteTrip(id, session.userId);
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
