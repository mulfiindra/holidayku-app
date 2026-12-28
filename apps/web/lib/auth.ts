import { cookies } from "next/headers";
import { cache } from "react";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role?: "user" | "app_admin" | string;
  createdAt?: string;
}

export const SESSION_COOKIE_NAME = "holidayku_session";
const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Determines whether cookies should carry the Secure flag based on NODE_ENV or reverse proxy headers
 * (e.g. Cloudflare Tunnel sending X-Forwarded-Proto: https).
 */
export function isSecureRequest(headers: Headers): boolean {
  if (process.env.NODE_ENV === "production") return true;
  const proto = headers.get("x-forwarded-proto");
  if (!proto) return false;
  return proto.split(",")[0].trim().toLowerCase() === "https";
}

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

/**
 * Retrieves full user profile from Elysia API
 */
export async function getUserProfileWithApi(token: string): Promise<{
  success: boolean;
  user?: AuthUser;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/users/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal memuat profil pengguna.",
      };
    }

    return {
      success: true,
      user: data.user,
    };
  } catch (err) {
    console.error("[Auth] Error fetching profile with API:", err);
    return {
      success: false,
      error: "Gagal terhubung ke server backend API.",
    };
  }
}

/**
 * Updates full name with Elysia API
 */
export async function updateUserNameWithApi(
  token: string,
  name: string
): Promise<{
  success: boolean;
  user?: AuthUser;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/users/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name }),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal memperbarui nama pengguna.",
      };
    }

    return {
      success: true,
      user: data.user,
    };
  } catch (err) {
    console.error("[Auth] Error updating name with API:", err);
    return {
      success: false,
      error: "Gagal terhubung ke server backend API.",
    };
  }
}

/**
 * Changes password with Elysia API
 */
export async function changeUserPasswordWithApi(
  token: string,
  currentPassword: string,
  newPassword: string,
  confirmPassword: string
): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/users/me/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal mengubah kata sandi.",
      };
    }

    return {
      success: true,
      message: data.message || "Kata sandi berhasil diubah.",
    };
  } catch (err) {
    console.error("[Auth] Error changing password with API:", err);
    return {
      success: false,
      error: "Gagal terhubung ke server backend API.",
    };
  }
}

/**
 * Uploads user avatar with Elysia API
 */
export async function uploadUserAvatarWithApi(
  token: string,
  formData: FormData
): Promise<{
  success: boolean;
  avatarUrl?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/users/me/avatar`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal mengunggah foto profil.",
      };
    }

    return {
      success: true,
      avatarUrl: data.avatarUrl,
    };
  } catch (err) {
    console.error("[Auth] Error uploading avatar with API:", err);
    return {
      success: false,
      error: "Gagal terhubung ke server backend API.",
    };
  }
}

/**
 * Deletes user avatar with Elysia API
 */
export async function deleteUserAvatarWithApi(token: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const res = await fetch(`${API_URL}/users/me/avatar`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.status !== "success") {
      return {
        success: false,
        error: data.message || "Gagal menghapus foto profil.",
      };
    }

    return {
      success: true,
    };
  } catch (err) {
    console.error("[Auth] Error deleting avatar with API:", err);
    return {
      success: false,
      error: "Gagal terhubung ke server backend API.",
    };
  }
}

