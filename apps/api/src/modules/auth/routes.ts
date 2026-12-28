import { Elysia } from "elysia";
import { isSecureRequest } from "../../config/env";
import { extractToken } from "../../shared/auth";
import { registerSchema, loginSchema } from "./schema";
import {
  registerUser,
  loginUser,
  getCurrentUser,
  logoutUser,
} from "./service";

export const authRoutes = new Elysia()
  // POST /auth/register
  .post(
    "/auth/register",
    async ({ body, set }) => {
      const result = await registerUser(body);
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
        user: result.data!.user,
      };
    },
    {
      body: registerSchema,
    }
  )

  // POST /auth/login
  .post(
    "/auth/login",
    async ({ body, headers, set }) => {
      const result = await loginUser(body);
      set.status = result.status;

      if (!result.success) {
        return {
          status: "error",
          message: result.message,
        };
      }

      const { user, token } = result.data!;
      const secureCookie = isSecureRequest(headers as Record<string, string | undefined>);

      // Set cookie header
      const cookieOptions = [
        `holidayku_session=${encodeURIComponent(token)}`,
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        `Max-Age=${7 * 24 * 60 * 60}`,
        ...(secureCookie ? ["Secure"] : []),
      ].join("; ");

      set.headers["Set-Cookie"] = cookieOptions;

      return {
        status: "success",
        message: result.message,
        user,
        token,
      };
    },
    {
      body: loginSchema,
    }
  )

  // GET /auth/me - Validate current session
  .get("/auth/me", ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const user = getCurrentUser(token);

    if (!user) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    return {
      status: "success",
      user,
    };
  })

  // POST /auth/logout - Invalidate session and clear cookie
  .post("/auth/logout", ({ headers, set }) => {
    const reqHeaders = headers as Record<string, string | undefined>;
    const token = extractToken(reqHeaders);
    logoutUser(token);
    const secureCookie = isSecureRequest(reqHeaders);

    // Clear session cookie
    const clearCookie = [
      "holidayku_session=",
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      "Max-Age=0",
      "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
      ...(secureCookie ? ["Secure"] : []),
    ].join("; ");

    set.headers["Set-Cookie"] = clearCookie;
    set.headers["Cache-Control"] = "no-store, no-cache, must-revalidate";

    return {
      status: "success",
      message: "Logout berhasil.",
    };
  });
