import { Elysia } from "elysia";
import { extractToken, getSession } from "../../shared/auth";
import { createItinerarySchema, updateItinerarySchema } from "./schema";
import {
  listTripItineraries,
  createTripItinerary,
  getTripItinerary,
  updateTripItinerary,
  deleteTripItinerary,
} from "./service";

export const itineraryRoutes = new Elysia()
  // GET /trips/:id/itineraries - List all agendas for a trip (owner only)
  .get("/trips/:id/itineraries", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await listTripItineraries(tripId, session.userId);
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

  // POST /trips/:id/itineraries - Create new agenda in trip (owner only)
  .post(
    "/trips/:id/itineraries",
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

      const result = await createTripItinerary(tripId, session.userId, (body as Record<string, any>) || {});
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
      body: createItinerarySchema,
    }
  )

  // GET /trips/:id/itineraries/:itineraryId - Detail of an agenda (owner only)
  .get("/trips/:id/itineraries/:itineraryId", async ({ params: { id: tripId, itineraryId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getTripItinerary(tripId, itineraryId, session.userId);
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

  // PATCH /trips/:id/itineraries/:itineraryId - Edit agenda (owner only)
  .patch(
    "/trips/:id/itineraries/:itineraryId",
    async ({ params: { id: tripId, itineraryId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await updateTripItinerary(
        tripId,
        itineraryId,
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
      body: updateItinerarySchema,
    }
  )

  // DELETE /trips/:id/itineraries/:itineraryId - Delete agenda (owner only)
  .delete("/trips/:id/itineraries/:itineraryId", async ({ params: { id: tripId, itineraryId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await deleteTripItinerary(tripId, itineraryId, session.userId);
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
