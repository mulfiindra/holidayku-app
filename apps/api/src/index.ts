import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import postgres from "postgres";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import path from "path";
import fs from "fs";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL belum dikonfigurasi");
}

const sql = postgres(databaseUrl);

// Uploads directory for user avatars
const UPLOAD_DIR = path.resolve(import.meta.dir, "../uploads/avatars");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ── In-Memory Session Store ──────────────────────────────────────────────────
// Session store with token-based lookup, cryptographic IDs, and 7-day expiration.
interface SessionData {
  userId: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  createdAt: number;
  expiresAt: number;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const sessions = new Map<string, SessionData>();

function createSession(user: { id: string; name: string; email: string; avatarUrl?: string | null }): { token: string; session: SessionData } {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  const session: SessionData = {
    userId: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || null,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  sessions.set(token, session);
  return { token, session };
}

function getSession(token: string | undefined): SessionData | null {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function destroySession(token: string | undefined): boolean {
  if (!token) return false;
  return sessions.delete(token);
}

// Invalidate other active sessions for this user (e.g. upon password change)
function revokeOtherSessions(userId: string, currentToken: string): void {
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId && token !== currentToken) {
      sessions.delete(token);
    }
  }
}

// Helper to extract session token from Authorization header or Cookie
function extractToken(headers: Record<string, string | undefined>): string | undefined {
  const authHeader = headers["authorization"];
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.substring(7).trim();
  }

  const cookieHeader = headers["cookie"];
  if (cookieHeader) {
    const match = cookieHeader.match(/holidayku_session=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }

  return undefined;
}

const isProduction = process.env.NODE_ENV === "production";

// ── Elysia App Setup ─────────────────────────────────────────────────────────
const app = new Elysia()
  .use(
    cors({
      origin: [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
      ],
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    })
  )

  // Health check
  .get("/health", () => ({
    status: "ok",
    service: "holidayku-api",
    timestamp: new Date().toISOString(),
  }))

  // Database connectivity check
  .get("/db-check", async () => {
    const [database] = await sql`
      SELECT current_database() AS name
    `;

    const tables = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `;

    return {
      status: "connected",
      database: database.name,
      tables: tables.map((table) => table.table_name),
    };
  })

  // ── Authentication Endpoints ───────────────────────────────────────────────

  // POST /auth/register
  .post(
    "/auth/register",
    async ({ body, set }) => {
      const { name, email, password } = body;

      const trimmedName = name ? name.trim() : "";
      const trimmedEmail = email ? email.trim() : "";

      if (!trimmedName) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama lengkap wajib diisi.",
        };
      }

      if (trimmedName.length < 2 || trimmedName.length > 100) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama lengkap harus memiliki panjang 2 hingga 100 karakter.",
        };
      }

      if (!trimmedEmail) {
        set.status = 400;
        return {
          status: "error",
          message: "Alamat email wajib diisi.",
        };
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail) || trimmedEmail.length > 255) {
        set.status = 400;
        return {
          status: "error",
          message: "Format alamat email tidak valid.",
        };
      }

      if (!password || password.length < 8) {
        set.status = 400;
        return {
          status: "error",
          message: "Kata sandi minimal 8 karakter.",
        };
      }

      if (password.length > 128) {
        set.status = 400;
        return {
          status: "error",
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
        set.status = 409;
        return {
          status: "error",
          message: "Email sudah terdaftar. Silakan login atau gunakan email lain.",
        };
      }

      // Hash password securely with bcrypt
      const hashedPassword = bcrypt.hashSync(password, 10);

      try {
        const [newUser] = await sql`
          INSERT INTO users (name, email, password, created_at, updated_at)
          VALUES (${trimmedName}, ${normalizedEmail}, ${hashedPassword}, NOW(), NOW())
          RETURNING id, name, email, created_at
        `;

        set.status = 201;
        return {
          status: "success",
          message: "Registrasi berhasil. Silakan login dengan akun yang telah dibuat.",
          user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
          },
        };
      } catch (dbErr: any) {
        if (dbErr?.code === "23505") {
          set.status = 409;
          return {
            status: "error",
            message: "Email sudah terdaftar. Silakan login atau gunakan email lain.",
          };
        }
        console.error("[Register Error]", dbErr);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat mendaftarkan akun.",
        };
      }
    },
    {
      body: t.Object({
        name: t.String(),
        email: t.String(),
        password: t.String(),
      }),
    }
  )

  // POST /auth/login
  .post(
    "/auth/login",
    async ({ body, set }) => {
      const { email, password } = body;

      if (!email || !password) {
        set.status = 400;
        return {
          status: "error",
          message: "Email dan password wajib diisi.",
        };
      }

      const normalizedEmail = email.toLowerCase().trim();

      // Query user by email
      const users = await sql`
        SELECT id, name, email, password, avatar_url
        FROM users
        WHERE LOWER(email) = ${normalizedEmail}
        LIMIT 1
      `;

      if (users.length === 0) {
        set.status = 401;
        return {
          status: "error",
          message: "Email atau password salah.",
        };
      }

      const user = users[0];
      const isPasswordValid = bcrypt.compareSync(password, user.password);

      if (!isPasswordValid) {
        set.status = 401;
        return {
          status: "error",
          message: "Email atau password salah.",
        };
      }

      // Create secure session
      const { token } = createSession({
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatar_url,
      });

      // Set cookie header
      const cookieOptions = [
        `holidayku_session=${encodeURIComponent(token)}`,
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        `Max-Age=${7 * 24 * 60 * 60}`,
        ...(isProduction ? ["Secure"] : []),
      ].join("; ");

      set.headers["Set-Cookie"] = cookieOptions;

      return {
        status: "success",
        message: "Login berhasil.",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          avatarUrl: user.avatar_url || null,
        },
        token,
      };
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
      }),
    }
  )

  // GET /auth/me - Validate current session
  .get("/auth/me", ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    return {
      status: "success",
      user: {
        id: session.userId,
        name: session.name,
        email: session.email,
        avatarUrl: session.avatarUrl || null,
      },
    };
  })

  // POST /auth/logout - Invalidate session and clear cookie
  .post("/auth/logout", ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    destroySession(token);

    // Clear session cookie
    const clearCookie = [
      "holidayku_session=",
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      "Max-Age=0",
      "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
      ...(isProduction ? ["Secure"] : []),
    ].join("; ");

    set.headers["Set-Cookie"] = clearCookie;
    set.headers["Cache-Control"] = "no-store, no-cache, must-revalidate";

    return {
      status: "success",
      message: "Logout berhasil.",
    };
  })

  // ── Static Avatar Serving ──────────────────────────────────────────────────
  .get("/uploads/avatars/:filename", ({ params: { filename }, set }) => {
    const safeFilename = path.basename(filename);
    const filePath = path.join(UPLOAD_DIR, safeFilename);

    if (!fs.existsSync(filePath)) {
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

    const [user] = await sql`
      SELECT id, name, email, avatar_url, created_at, updated_at
      FROM users
      WHERE id = ${session.userId}
      LIMIT 1
    `;

    if (!user) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengguna tidak ditemukan.",
      };
    }

    return {
      status: "success",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatar_url || null,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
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

      const { name } = body;
      const trimmedName = name ? name.trim() : "";

      if (!trimmedName) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama lengkap wajib diisi.",
        };
      }

      if (trimmedName.length < 2 || trimmedName.length > 100) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama lengkap harus memiliki panjang 2 hingga 100 karakter.",
        };
      }

      const [updatedUser] = await sql`
        UPDATE users
        SET name = ${trimmedName}, updated_at = NOW()
        WHERE id = ${session.userId}
        RETURNING id, name, email, avatar_url, created_at, updated_at
      `;

      // Update name in in-memory session
      session.name = trimmedName;

      return {
        status: "success",
        message: "Nama lengkap berhasil diperbarui.",
        user: {
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          avatarUrl: updatedUser.avatar_url || null,
          createdAt: updatedUser.created_at,
          updatedAt: updatedUser.updated_at,
        },
      };
    },
    {
      body: t.Object({
        name: t.String(),
      }),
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

      const file = (body as any)?.file as File | undefined;
      if (!file) {
        set.status = 400;
        return {
          status: "error",
          message: "File gambar profil wajib disertakan.",
        };
      }

      // 2 MB size limit
      const MAX_SIZE = 2 * 1024 * 1024;
      if (file.size > MAX_SIZE) {
        set.status = 400;
        return {
          status: "error",
          message: "Ukuran file terlalu besar. Maksimum ukuran file adalah 2 MB.",
        };
      }

      // Inspect binary magic bytes
      const arrayBuffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);

      let ext: string | null = null;
      // JPEG: FF D8 FF
      if (uint8.length >= 3 && uint8[0] === 0xff && uint8[1] === 0xd8 && uint8[2] === 0xff) {
        ext = "jpg";
      }
      // PNG: 89 50 4E 47 0D 0A 1A 0A
      else if (
        uint8.length >= 8 &&
        uint8[0] === 0x89 &&
        uint8[1] === 0x50 &&
        uint8[2] === 0x4e &&
        uint8[3] === 0x47 &&
        uint8[4] === 0x0d &&
        uint8[5] === 0x0a &&
        uint8[6] === 0x1a &&
        uint8[7] === 0x0a
      ) {
        ext = "png";
      }
      // WebP: RIFF (bytes 0-3) + WEBP (bytes 8-11)
      else if (
        uint8.length >= 12 &&
        uint8[0] === 0x52 &&
        uint8[1] === 0x49 &&
        uint8[2] === 0x46 &&
        uint8[3] === 0x46 &&
        uint8[8] === 0x57 &&
        uint8[9] === 0x45 &&
        uint8[10] === 0x42 &&
        uint8[11] === 0x50
      ) {
        ext = "webp";
      }

      if (!ext) {
        set.status = 400;
        return {
          status: "error",
          message: "Format file tidak didukung. Harap unggah file foto asli bertipe JPEG, PNG, atau WebP.",
        };
      }

      // Generate safe random filename
      const safeFilename = `avatar-${session.userId}-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
      const filePath = path.join(UPLOAD_DIR, safeFilename);

      // Write file to uploads directory
      await Bun.write(filePath, arrayBuffer);

      // Query old avatar url to remove previous file cleanly
      const [currentUser] = await sql`
        SELECT avatar_url
        FROM users
        WHERE id = ${session.userId}
        LIMIT 1
      `;

      const avatarUrl = `/uploads/avatars/${safeFilename}`;

      // Update database record
      await sql`
        UPDATE users
        SET avatar_url = ${avatarUrl}, updated_at = NOW()
        WHERE id = ${session.userId}
      `;

      // Update in-memory session
      session.avatarUrl = avatarUrl;

      // Clean up previous uploaded avatar file safely
      if (currentUser?.avatar_url && currentUser.avatar_url.startsWith("/uploads/avatars/")) {
        try {
          const oldFile = path.basename(currentUser.avatar_url);
          const oldFilePath = path.join(UPLOAD_DIR, oldFile);
          if (fs.existsSync(oldFilePath) && oldFilePath !== filePath) {
            fs.unlinkSync(oldFilePath);
          }
        } catch (cleanupErr) {
          console.warn("[Avatar Cleanup Warning]", cleanupErr);
        }
      }

      return {
        status: "success",
        message: "Foto profil berhasil diperbarui.",
        avatarUrl,
      };
    },
    {
      body: t.Object({
        file: t.File(),
      }),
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

    const [currentUser] = await sql`
      SELECT avatar_url
      FROM users
      WHERE id = ${session.userId}
      LIMIT 1
    `;

    // Reset avatar_url in database
    await sql`
      UPDATE users
      SET avatar_url = NULL, updated_at = NOW()
      WHERE id = ${session.userId}
    `;

    // Reset in-memory session
    session.avatarUrl = null;

    // Clean up file if present
    if (currentUser?.avatar_url && currentUser.avatar_url.startsWith("/uploads/avatars/")) {
      try {
        const oldFile = path.basename(currentUser.avatar_url);
        const oldFilePath = path.join(UPLOAD_DIR, oldFile);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      } catch (cleanupErr) {
        console.warn("[Avatar Delete Cleanup Warning]", cleanupErr);
      }
    }

    return {
      status: "success",
      message: "Foto profil berhasil dihapus.",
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

      const { currentPassword, newPassword, confirmPassword } = body;

      if (!currentPassword || !newPassword || !confirmPassword) {
        set.status = 400;
        return {
          status: "error",
          message: "Semua kolom kata sandi wajib diisi.",
        };
      }

      if (newPassword !== confirmPassword) {
        set.status = 400;
        return {
          status: "error",
          message: "Konfirmasi kata sandi baru tidak cocok.",
        };
      }

      if (newPassword.length < 8) {
        set.status = 400;
        return {
          status: "error",
          message: "Kata sandi baru minimal 8 karakter.",
        };
      }

      if (newPassword.length > 128) {
        set.status = 400;
        return {
          status: "error",
          message: "Kata sandi baru maksimal 128 karakter.",
        };
      }

      const [user] = await sql`
        SELECT password
        FROM users
        WHERE id = ${session.userId}
        LIMIT 1
      `;

      if (!user) {
        set.status = 404;
        return {
          status: "error",
          message: "Pengguna tidak ditemukan.",
        };
      }

      const isCurrentValid = bcrypt.compareSync(currentPassword, user.password);
      if (!isCurrentValid) {
        set.status = 400;
        return {
          status: "error",
          message: "Kata sandi saat ini salah.",
        };
      }

      // Hash new password using same cost factor (10)
      const hashedPassword = bcrypt.hashSync(newPassword, 10);

      await sql`
        UPDATE users
        SET password = ${hashedPassword}, updated_at = NOW()
        WHERE id = ${session.userId}
      `;

      // Invalidate all other active sessions for this user, while keeping current session
      if (token) {
        revokeOtherSessions(session.userId, token);
      }

      return {
        status: "success",
        message: "Kata sandi berhasil diubah.",
      };
    },
    {
      body: t.Object({
        currentPassword: t.String(),
        newPassword: t.String(),
        confirmPassword: t.String(),
      }),
    }
  )

  // ── Existing Endpoints ─────────────────────────────────────────────────────
  .get("/trips", async () => {
    const trips = await sql`
      SELECT *
      FROM trips
      LIMIT 100
    `;

    return {
      status: "success",
      count: trips.length,
      data: trips,
    };
  })

  .listen(3001);

console.log(`Elysia running on port ${app.server?.port}`);