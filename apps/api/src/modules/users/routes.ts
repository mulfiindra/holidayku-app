import { Elysia } from "elysia";
import { extractToken, getSession } from "../../shared/auth";
import {
  updateProfileSchema,
  uploadAvatarSchema,
  changePasswordSchema,
} from "./schema";
import {
  getAvatarFilePath,
  getUserProfile,
  updateUserProfile,
  uploadUserAvatar,
  deleteUserAvatar,
  changeUserPassword,
} from "./service";

export const userRoutes = new Elysia()
  // ── Static Avatar Serving ──────────────────────────────────────────────────
  .get("/uploads/avatars/:filename", ({ params: { filename }, set }) => {
    const filePath = getAvatarFilePath(filename);

    if (!filePath) {
      set.status = 404;
      return "Foto tidak ditemukan.";
    }

    set.headers["Cache-Control"] = "public, max-age=86400";
    return Bun.file(filePath);
  })

  // ── User Profile Endpoints ─────────────────────────────────────────────────

  // GET /users/me - Retrieve current authenticated user's full profile
  .get("/users/me", async ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await getUserProfile(session.userId);
    set.status = result.status;

    if (!result.success) {
      return {
        status: "error",
        message: result.message,
      };
    }

    return {
      status: "success",
      user: result.data,
    };
  })

  // PATCH /users/me - Update full name
  .patch(
    "/users/me",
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

      const result = await updateUserProfile(session.userId, body.name);
      set.status = result.status;

      if (!result.success) {
        return {
          status: "error",
          message: result.message,
        };
      }

      // Update name in in-memory session
      session.name = body.name.trim();

      return {
        status: "success",
        message: result.message,
        user: result.data.user,
      };
    },
    {
      body: updateProfileSchema,
    }
  )

  // POST /users/me/avatar - Upload or replace profile photo
  .post(
    "/users/me/avatar",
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

      const result = await uploadUserAvatar(session.userId, (body as any)?.file);
      set.status = result.status;

      if (!result.success) {
        return {
          status: "error",
          message: result.message,
        };
      }

      // Update in-memory session
      session.avatarUrl = result.data.avatarUrl;

      return {
        status: "success",
        message: result.message,
        avatarUrl: result.data.avatarUrl,
      };
    },
    {
      body: uploadAvatarSchema,
    }
  )

  // DELETE /users/me/avatar - Remove profile photo
  .delete("/users/me/avatar", async ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const result = await deleteUserAvatar(session.userId);
    set.status = result.status;

    if (!result.success) {
      return {
        status: "error",
        message: result.message,
      };
    }

    // Reset in-memory session
    session.avatarUrl = null;

    return {
      status: "success",
      message: result.message,
    };
  })

  // PATCH /users/me/password - Change password
  .patch(
    "/users/me/password",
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

      const result = await changeUserPassword(session.userId, token, body);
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
    },
    {
      body: changePasswordSchema,
    }
  );
