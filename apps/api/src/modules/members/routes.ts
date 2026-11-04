import { Elysia } from "elysia";
import { extractToken, getSession } from "../../shared/auth";
import { addMemberSchema, updateMemberSchema } from "./schema";
import {
  listTripMembers,
  addTripMember,
  updateTripMember,
  deleteTripMember,
} from "./service";

export const memberRoutes = new Elysia()
  // GET /trips/:id/members - List members of a trip (owner only)
  .get("/trips/:id/members", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await listTripMembers(tripId, session.userId);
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

  // POST /trips/:id/members - Add new member to an existing trip (owner only)
  .post(
    "/trips/:id/members",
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

      const result = await addTripMember(
        tripId,
        session.userId,
        session.name || "",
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
      body: addMemberSchema,
    }
  )

  // PATCH /trips/:id/members/:memberId - Update member (name, status) (owner only)
  .patch(
    "/trips/:id/members/:memberId",
    async ({ params: { id: tripId, memberId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const result = await updateTripMember(
        tripId,
        memberId,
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
      body: updateMemberSchema,
    }
  )

  // DELETE /trips/:id/members/:memberId - Remove member from trip (owner only)
  .delete("/trips/:id/members/:memberId", async ({ params: { id: tripId, memberId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await deleteTripMember(tripId, memberId, session.userId);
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
