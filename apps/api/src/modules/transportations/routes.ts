import { Elysia } from "elysia";
import { extractToken, getSession } from "../../shared/auth";
import { createTransportationSchema, updateTransportationSchema } from "./schema";
import {
  listTripTransportations,
  createTripTransportation,
  getTripTransportation,
  updateTripTransportation,
  deleteTripTransportation,
} from "./service";

export const transportationRoutes = new Elysia()
  // GET /trips/:id/transportations - List all transportations for a trip (owner only)
  .get("/trips/:id/transportations", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await listTripTransportations(tripId, session.userId);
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

  // POST /trips/:id/transportations - Add transportation (owner only)
  .post(
    "/trips/:id/transportations",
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

      const result = await createTripTransportation(tripId, session.userId, (body as Record<string, any>) || {});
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
      body: createTransportationSchema,
    }
  )

  // GET /trips/:id/transportations/:transportationId - Detail of a transportation (owner only)
  .get("/trips/:id/transportations/:transportationId", async ({ params: { id: tripId, transportationId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getTripTransportation(tripId, transportationId, session.userId);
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

  // PATCH /trips/:id/transportations/:transportationId - Edit transportation (owner only)
  .patch(
    "/trips/:id/transportations/:transportationId",
    async ({ params: { id: tripId, transportationId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await updateTripTransportation(
        tripId,
        transportationId,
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
      body: updateTransportationSchema,
    }
  )

  // DELETE /trips/:id/transportations/:transportationId - Delete transportation (owner only)
  .delete("/trips/:id/transportations/:transportationId", async ({ params: { id: tripId, transportationId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await deleteTripTransportation(tripId, transportationId, session.userId);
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
