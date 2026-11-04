import bcrypt from "bcryptjs";
import { sql } from "../../config/database";
import {
  createSession,
  getSession,
  destroySession,
  type SessionData,
} from "../../shared/auth";
import { logActivity } from "../../shared/activity-log";
import type { RegisterInput, LoginInput } from "./schema";

export interface ServiceResult<T = any> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
}

export interface AuthUserData {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: string;
}

export async function registerUser(input: RegisterInput): Promise<ServiceResult<{ user: AuthUserData }>> {
  const { name, email, password } = input;

  const trimmedName = name ? name.trim() : "";
  const trimmedEmail = email ? email.trim() : "";

  if (!trimmedName) {
    return {
      success: false,
      status: 400,
      message: "Nama lengkap wajib diisi.",
    };
  }

  if (trimmedName.length < 2 || trimmedName.length > 100) {
    return {
      success: false,
      status: 400,
      message: "Nama lengkap harus memiliki panjang 2 hingga 100 karakter.",
    };
  }

  if (!trimmedEmail) {
    return {
      success: false,
      status: 400,
      message: "Alamat email wajib diisi.",
    };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail) || trimmedEmail.length > 255) {
    return {
      success: false,
      status: 400,
      message: "Format alamat email tidak valid.",
    };
  }

  if (!password || password.length < 8) {
    return {
      success: false,
      status: 400,
      message: "Kata sandi minimal 8 karakter.",
    };
  }

  if (password.length > 128) {
    return {
      success: false,
      status: 400,
      message: "Kata sandi maksimal 128 karakter.",
    };
  }

  const normalizedEmail = trimmedEmail.toLowerCase();

  // Check if email is already taken
  const existingUsers = await sql`
    SELECT id
    FROM users
    WHERE LOWER(email) = ${normalizedEmail}
    LIMIT 1
  `;

  if (existingUsers.length > 0) {
    return {
      success: false,
      status: 409,
      message: "Email sudah terdaftar. Silakan login atau gunakan email lain.",
    };
  }

  // Hash password securely with bcrypt
  const hashedPassword = bcrypt.hashSync(password, 10);

  try {
    const [newUser] = await sql`
      INSERT INTO users (name, email, password, role, created_at, updated_at)
      VALUES (${trimmedName}, ${normalizedEmail}, ${hashedPassword}, 'user', NOW(), NOW())
      RETURNING id, name, email, role, created_at
    `;

    return {
      success: true,
      status: 201,
      message: "Registrasi berhasil. Silakan login dengan akun yang telah dibuat.",
      data: {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role || "user",
        },
      },
    };
  } catch (dbErr: any) {
    if (dbErr?.code === "23505") {
      return {
        success: false,
        status: 409,
        message: "Email sudah terdaftar. Silakan login atau gunakan email lain.",
      };
    }
    console.error("[Register Error]", dbErr);
    return {
      success: false,
      status: 500,
      message: "Terjadi kesalahan server saat mendaftarkan akun.",
    };
  }
}

export async function loginUser(input: LoginInput): Promise<ServiceResult<{ user: AuthUserData; token: string }>> {
  const { email, password } = input;

  if (!email || !password) {
    return {
      success: false,
      status: 400,
      message: "Email dan password wajib diisi.",
    };
  }

  const normalizedEmail = email.toLowerCase().trim();

  // Query user by email
  const users = await sql`
    SELECT id, name, email, password, avatar_url, role, is_blocked
    FROM users
    WHERE LOWER(email) = ${normalizedEmail}
    LIMIT 1
  `;

  if (users.length === 0) {
    return {
      success: false,
      status: 401,
      message: "Email atau password salah.",
    };
  }

  const user = users[0];

  // Security validation: Blocked user cannot log in
  if (user.is_blocked) {
    return {
      success: false,
      status: 403,
      message: "Akun Anda telah dinonaktifkan atau diblokir oleh Administrator. Silakan hubungi dukungan jika ini adalah kesalahan.",
    };
  }

  const isPasswordValid = bcrypt.compareSync(password, user.password);

  if (!isPasswordValid) {
    return {
      success: false,
      status: 401,
      message: "Email atau password salah.",
    };
  }

  const userRole = user.role === "app_admin" ? "app_admin" : "user";

  // Create secure session
  const { token } = createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatar_url,
    role: userRole,
  });

  // Log activity when app_admin logs in
  if (userRole === "app_admin") {
    logActivity({
      actorId: user.id,
      actorEmail: user.email,
      action: "admin_login",
      entityType: "auth",
      details: { message: "Administrator Aplikasi login ke dashboard" },
    });
  }

  return {
    success: true,
    status: 200,
    message: "Login berhasil.",
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatar_url || null,
        role: userRole,
      },
      token,
    },
  };
}

export function getCurrentUser(token: string | undefined): AuthUserData | null {
  const session = getSession(token);
  if (!session) return null;

  return {
    id: session.userId,
    name: session.name,
    email: session.email,
    avatarUrl: session.avatarUrl || null,
    role: session.role || "user",
  };
}

export function logoutUser(token: string | undefined): boolean {
  return destroySession(token);
}

