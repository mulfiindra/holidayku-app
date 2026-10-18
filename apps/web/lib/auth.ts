import { cookies } from "next/headers";
import { cache } from "react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export const SESSION_COOKIE_NAME = "holidayku_session";
const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Validates credentials against Elysia API
 */
export async function authenticateWithApi(email: string, password: string): Promise<{
  success: boolean;
  user?: AuthUser;
  token?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const data = await res.json();

    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Email atau password salah.",
      };
    }

    return {
      success: true,
      user: data.user,
      token: data.token,
    };
  } catch (err) {
    console.error("[Auth] Connection error to backend API:", err);
    return {
      success: false,
      error: "Tidak dapat terhubung ke server backend API. Pastikan service API berjalan pada port 3001.",
    };
  }
}

/**
 * Registers a new user with Elysia API
 */
export async function registerWithApi(name: string, email: string, password: string): Promise<{
  success: boolean;
  user?: AuthUser;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
      cache: "no-store",
    });

    const data = await res.json();

    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal melakukan registrasi.",
      };
    }

    return {
      success: true,
      user: data.user,
    };
  } catch (err) {
    console.error("[Auth] Connection error to backend API during register:", err);
    return {
      success: false,
      error: "Tidak dapat terhubung ke server backend API. Pastikan service API berjalan.",
    };
  }
}

/**
 * Validates session token with Elysia API (memoized per-request)
 */
export const verifySessionWithApi = cache(async (token: string): Promise<AuthUser | null> => {
  try {
    const res = await fetch(`${API_URL}/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data.status === "success" && data.user) {
      return data.user as AuthUser;
    }
    return null;
  } catch (err) {
    console.error("[Auth] Error verifying session with API:", err);
    return null;
  }
});

/**
 * Destroys session on Elysia API
 */
export async function destroySessionOnApi(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    return res.ok;
  } catch (err) {
    console.error("[Auth] Error destroying session on API:", err);
    return false;
  }
}

/**
 * Gets currently authenticated user from Next.js Server Components / Actions (memoized per-request)
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

  if (!sessionCookie?.value) {
    return null;
  }

  const user = await verifySessionWithApi(sessionCookie.value);
  return user;
});
