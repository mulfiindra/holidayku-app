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
  role: "user" | "app_admin";
  createdAt: number;
  expiresAt: number;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const sessions = new Map<string, SessionData>();

// In-Memory cache of blocked user IDs for O(1) synchronous validation on every authenticated request
const blockedUserIds = new Set<string>();

// Asynchronously load blocked users into memory cache on API startup
(async () => {
  try {
    const blockedRows = await sql`SELECT id FROM users WHERE is_blocked = true`;
    for (const row of blockedRows) {
      blockedUserIds.add(row.id);
    }
    if (blockedUserIds.size > 0) {
      console.log(`[Auth] Loaded ${blockedUserIds.size} blocked user(s) into memory cache.`);
    }
  } catch (err) {
    console.error("[Auth] Error loading blocked users cache:", err);
  }
})();

function createSession(user: { id: string; name: string; email: string; avatarUrl?: string | null; role?: string }): { token: string; session: SessionData } {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  const session: SessionData = {
    userId: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || null,
    role: user.role === "app_admin" ? "app_admin" : "user",
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  sessions.set(token, session);
  return { token, session };
}

// ── Role Authorization Guard for Application Admin ─────────────────────────
function requireAppAdmin(headers: Record<string, string | undefined>, set: any): SessionData | null {
  const token = extractToken(headers);
  const session = getSession(token);
  if (!session) {
    set.status = 401;
    return null;
  }
  if (session.role !== "app_admin") {
    set.status = 403;
    return null;
  }
  return session;
}

// ── Application Activity Logger ─────────────────────────────────────────────
async function logActivity(params: {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  details?: any;
  outcome?: "success" | "failure";
}) {
  try {
    await sql`
      INSERT INTO activity_logs (actor_id, actor_email, action, entity_type, entity_id, details, outcome, created_at)
      VALUES (
        ${params.actorId || null},
        ${params.actorEmail || null},
        ${params.action},
        ${params.entityType || null},
        ${params.entityId || null},
        ${params.details ? JSON.stringify(params.details) : null},
        ${params.outcome || 'success'},
        NOW()
      )
    `;
  } catch (err) {
    console.error("[ActivityLog Error]", err);
  }
}

function getSession(token: string | undefined): SessionData | null {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }

  // Enforce block status validation on every authenticated request
  if (blockedUserIds.has(session.userId)) {
    sessions.delete(token);
    return null;
  }

  return session;
}

function destroySession(token: string | undefined): boolean {
  if (!token) return false;
  return sessions.delete(token);
}

// Invalidate all active sessions for this user (e.g. upon user block)
function revokeAllSessions(userId: string): void {
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId) {
      sessions.delete(token);
    }
  }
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

// ── In-Memory Member Session Store ───────────────────────────────────────────
interface MemberSessionData {
  memberId: string;
  tripId: string;
  name: string;
  memberCode: string;
  role: string;
  createdAt: number;
  expiresAt: number;
}

const MEMBER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const memberSessions = new Map<string, MemberSessionData>();

function createMemberSession(member: {
  id: string;
  tripId: string;
  name: string;
  memberCode: string;
  role: string;
}): { token: string; session: MemberSessionData } {
  const token = `mem_${randomBytes(32).toString("hex")}`;
  const now = Date.now();
  const session: MemberSessionData = {
    memberId: member.id,
    tripId: member.tripId,
    name: member.name,
    memberCode: member.memberCode,
    role: member.role,
    createdAt: now,
    expiresAt: now + MEMBER_SESSION_TTL_MS,
  };
  memberSessions.set(token, session);
  return { token, session };
}

function getMemberSession(token: string | undefined): MemberSessionData | null {
  if (!token) return null;
  const session = memberSessions.get(token);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    memberSessions.delete(token);
    return null;
  }
  return session;
}

function destroyMemberSession(token: string | undefined): boolean {
  if (!token) return false;
  return memberSessions.delete(token);
}

function extractMemberToken(headers: Record<string, string | undefined>): string | undefined {
  const authHeader = headers["authorization"];
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const candidate = authHeader.substring(7).trim();
    if (candidate.startsWith("mem_")) return candidate;
  }

  const customHeader = headers["x-member-token"];
  if (customHeader && customHeader.trim().startsWith("mem_")) {
    return customHeader.trim();
  }

  const cookieHeader = headers["cookie"];
  if (cookieHeader) {
    const match = cookieHeader.match(/holidayku_member_session=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }

  return undefined;
}

// Helper to resolve either a Member session or an Admin user mapped to a participant on a trip
async function resolveParticipantSession(
  headers: Record<string, string | undefined>,
  explicitTripId?: string
): Promise<MemberSessionData | null> {
  const tripIdCandidate = explicitTripId || headers["x-trip-id"] || headers["x-holidayku-trip-id"];

  // 1. If explicitTripId or trip header is present, check if caller is an Admin for this trip
  const adminToken = extractToken(headers);
  const adminSession = getSession(adminToken);
  if (adminSession && tripIdCandidate) {
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (uuidRegex.test(tripIdCandidate)) {
      try {
        const adminMembers = await sql`
          SELECT tm.id, tm.trip_id, tm.name, tm.member_code, tm.role, tm.status
          FROM trip_members tm
          JOIN trips t ON t.id = tm.trip_id
          WHERE tm.trip_id = ${tripIdCandidate} 
            AND tm.user_id = ${adminSession.userId} 
            AND t.user_id = ${adminSession.userId}
            AND tm.role = 'admin'
            AND tm.status = 'active'
          LIMIT 1
        `;

        if (adminMembers.length > 0) {
          const m = adminMembers[0];
          return {
            memberId: m.id,
            tripId: m.trip_id,
            name: m.name || adminSession.name,
            memberCode: m.member_code,
            role: m.role || "admin",
            createdAt: Date.now(),
            expiresAt: adminSession.expiresAt,
          };
        }
      } catch (err) {
        console.error("[resolveParticipantSession Admin Error]", err);
      }
    }
  }

  // 2. Try regular member session (strictly bound to member's own trip)
  const memberToken = extractMemberToken(headers);
  const memberSession = getMemberSession(memberToken);
  if (memberSession) {
    return memberSession;
  }

  return null;
}

// Cryptographically secure, unique member code generator
async function generateUniqueMemberCode(dbOrTx: any): Promise<string> {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 10; attempt++) {
    const bytes = randomBytes(6);
    let code = "MEM-";
    for (let i = 0; i < 6; i++) {
      code += chars[bytes[i] % chars.length];
    }
    const [existing] = await dbOrTx`
      SELECT id FROM trip_members WHERE member_code = ${code} LIMIT 1
    `;
    if (!existing) return code;
  }
  return `MEM-${randomBytes(4).toString("hex").toUpperCase()}`;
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
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/,
      ],
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "Cookie", "X-Member-Token"],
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
          INSERT INTO users (name, email, password, role, created_at, updated_at)
          VALUES (${trimmedName}, ${normalizedEmail}, ${hashedPassword}, 'user', NOW(), NOW())
          RETURNING id, name, email, role, created_at
        `;

        set.status = 201;
        return {
          status: "success",
          message: "Registrasi berhasil. Silakan login dengan akun yang telah dibuat.",
          user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role || "user",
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
        SELECT id, name, email, password, avatar_url, role, is_blocked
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

      // Security validation: Blocked user cannot log in
      if (user.is_blocked) {
        set.status = 403;
        return {
          status: "error",
          message: "Akun Anda telah dinonaktifkan atau diblokir oleh Administrator. Silakan hubungi dukungan jika ini adalah kesalahan.",
        };
      }

      const isPasswordValid = bcrypt.compareSync(password, user.password);

      if (!isPasswordValid) {
        set.status = 401;
        return {
          status: "error",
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
          role: userRole,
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
        role: session.role || "user",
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

  // ── Trip Helper Functions ──────────────────────────────────────────────────
  // Unique Trip Code generator with retry on collision
  // ── Trip Management Endpoints ──────────────────────────────────────────────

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

    const trips = await sql`
      SELECT id, trip_code, trip_name, destination, trip_type,
             start_date, end_date, description, created_at, updated_at
      FROM trips
      WHERE user_id = ${session.userId}
      ORDER BY start_date DESC, created_at DESC
    `;

    return {
      status: "success",
      count: trips.length,
      data: trips,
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

    const trips = await sql`
      SELECT id, trip_name, start_date, end_date, trip_type
      FROM trips
      WHERE user_id = ${session.userId}
    `;

    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    let upcomingCount = 0;
    let pastCount = 0;
    let ongoingCount = 0;

    for (const t of trips) {
      const s = typeof t.start_date === "string" ? t.start_date : new Date(t.start_date).toISOString().split("T")[0];
      const e = typeof t.end_date === "string" ? t.end_date : new Date(t.end_date).toISOString().split("T")[0];

      if (todayStr < s) {
        upcomingCount++;
      } else if (todayStr > e) {
        pastCount++;
      } else {
        ongoingCount++;
      }
    }

    return {
      status: "success",
      summary: {
        totalTrips: trips.length,
        upcomingTrips: upcomingCount,
        pastTrips: pastCount,
        ongoingTrips: ongoingCount,
      },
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

      const payload = body as Record<string, any>;
      const tripName = (payload.tripName ?? payload.trip_name)?.trim();
      const destination = payload.destination?.trim();
      const tripType = payload.tripType ?? payload.trip_type;
      const startDateRaw = payload.startDate ?? payload.start_date;
      const endDateRaw = payload.endDate ?? payload.end_date;
      const description = payload.description ? String(payload.description).trim() : null;

      if (!tripName) {
        set.status = 400;
        return { status: "error", message: "Nama perjalanan wajib diisi." };
      }
      if (tripName.length < 2 || tripName.length > 100) {
        set.status = 400;
        return { status: "error", message: "Nama perjalanan harus memiliki panjang 2 hingga 100 karakter." };
      }

      if (!destination) {
        set.status = 400;
        return { status: "error", message: "Destinasi utama wajib diisi." };
      }
      if (destination.length < 2 || destination.length > 100) {
        set.status = 400;
        return { status: "error", message: "Destinasi utama harus memiliki panjang 2 hingga 100 karakter." };
      }

      if (!tripType || (tripType !== "solo" && tripType !== "group")) {
        set.status = 400;
        return { status: "error", message: "Jenis perjalanan harus berupa 'solo' atau 'group'." };
      }

      if (!startDateRaw || !endDateRaw) {
        set.status = 400;
        return { status: "error", message: "Tanggal mulai dan tanggal selesai wajib diisi." };
      }

      const sDate = new Date(startDateRaw);
      const eDate = new Date(endDateRaw);
      if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) {
        set.status = 400;
        return { status: "error", message: "Format tanggal tidak valid." };
      }

      const sIso = String(startDateRaw).includes("T") ? sDate.toISOString().split("T")[0] : String(startDateRaw).split("T")[0];
      const eIso = String(endDateRaw).includes("T") ? eDate.toISOString().split("T")[0] : String(endDateRaw).split("T")[0];

      if (eIso < sIso) {
        set.status = 400;
        return { status: "error", message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." };
      }

      if (description && description.length > 1000) {
        set.status = 400;
        return { status: "error", message: "Deskripsi maksimal 1000 karakter." };
      }

      // Parse and validate member names if provided
      const rawMembers = payload.members;
      const memberNames: string[] = [];
      if (Array.isArray(rawMembers)) {
        for (const item of rawMembers) {
          const name = typeof item === "string" ? item.trim() : (item?.name ? String(item.name).trim() : "");
          if (name) {
            if (name.length < 2 || name.length > 100) {
              set.status = 400;
              return { status: "error", message: `Nama anggota "${name}" harus antara 2 hingga 100 karakter.` };
            }
            // Do not add creator again if their name was typed in members
            if (name.toLowerCase() !== (session.name || "").trim().toLowerCase()) {
              memberNames.push(name);
            }
          }
        }
      }

      // Generate unique trip code with collision retry
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let tripCode = "";
      for (let attempt = 0; attempt < 5; attempt++) {
        const bytes = randomBytes(6);
        let candidate = "TRP-";
        for (let i = 0; i < 6; i++) {
          candidate += chars[bytes[i] % chars.length];
        }
        const existing = await sql`SELECT id FROM trips WHERE trip_code = ${candidate} LIMIT 1`;
        if (existing.length === 0) {
          tripCode = candidate;
          break;
        }
      }
      if (!tripCode) {
        tripCode = `TRP-${Date.now().toString(36).toUpperCase()}`;
      }

      try {
        const [newTrip, createdMembers] = await sql.begin(async (tx) => {
          const [t] = await tx`
            INSERT INTO trips (
              trip_code, trip_name, destination, trip_type,
              start_date, end_date, description, user_id,
              created_at, updated_at
            )
            VALUES (
              ${tripCode}, ${tripName}, ${destination}, ${tripType},
              ${sIso}, ${eIso}, ${description}, ${session.userId},
              NOW(), NOW()
            )
            RETURNING id, trip_code, trip_name, destination, trip_type,
                      start_date, end_date, description, created_at, updated_at
          `;

          // Add creator as admin participant with member access code in trip_members
          const adminMemberCode = await generateUniqueMemberCode(tx);
          const [adminMember] = await tx`
            INSERT INTO trip_members (trip_id, user_id, name, member_code, role, status, joined_at, created_at, updated_at)
            VALUES (${t.id}, ${session.userId}, ${session.name}, ${adminMemberCode}, 'admin', 'active', NOW(), NOW(), NOW())
            ON CONFLICT (trip_id, user_id) DO UPDATE SET 
              name = EXCLUDED.name, 
              member_code = COALESCE(trip_members.member_code, EXCLUDED.member_code),
              updated_at = NOW()
            RETURNING id, trip_id, user_id, name, member_code, role, status, created_at
          `;

          // Generate unique codes and insert each member atomically
          const membersList: any[] = [];
          for (const mName of memberNames) {
            const memberCode = await generateUniqueMemberCode(tx);
            const [m] = await tx`
              INSERT INTO trip_members (trip_id, name, member_code, role, status, joined_at, created_at, updated_at)
              VALUES (${t.id}, ${mName}, ${memberCode}, 'member', 'active', NOW(), NOW(), NOW())
              RETURNING id, trip_id, user_id, name, member_code, role, status, created_at
            `;
            membersList.push(m);
          }

          return [t, [adminMember, ...membersList]];
        });

        set.status = 201;
        return {
          status: "success",
          message: "Perjalanan berhasil dibuat.",
          data: {
            ...newTrip,
            members: createdMembers,
          },
        };
      } catch (err: any) {
        console.error("[Create Trip Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat menyimpan perjalanan.",
        };
      }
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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(id)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    const trips = await sql`
      SELECT id, trip_code, trip_name, destination, trip_type,
             start_date, end_date, description, budget_notes, created_at, updated_at, user_id
      FROM trips
      WHERE id = ${id}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const members = await sql`
      SELECT id, trip_id, user_id, name, member_code, role, status, joined_at, created_at
      FROM trip_members
      WHERE trip_id = ${id}
      ORDER BY role ASC, created_at ASC
    `;

    const { user_id, ...safeTrip } = trips[0];
    return {
      status: "success",
      data: {
        ...safeTrip,
        members,
      },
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

      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      if (!uuidRegex.test(id)) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan.",
        };
      }

      const existingTrips = await sql`
        SELECT id, trip_name, destination, trip_type, start_date, end_date, description, budget_notes, user_id
        FROM trips
        WHERE id = ${id}
        LIMIT 1
      `;

      if (existingTrips.length === 0 || existingTrips[0].user_id !== session.userId) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
        };
      }

      const current = existingTrips[0];
      const payload = (body as Record<string, any>) || {};

      const tripName = payload.tripName !== undefined || payload.trip_name !== undefined
        ? (payload.tripName ?? payload.trip_name)?.trim()
        : current.trip_name;

      const destination = payload.destination !== undefined
        ? payload.destination?.trim()
        : current.destination;

      const tripType = payload.tripType !== undefined || payload.trip_type !== undefined
        ? (payload.tripType ?? payload.trip_type)
        : current.trip_type;

      const startDateRaw = payload.startDate !== undefined || payload.start_date !== undefined
        ? (payload.startDate ?? payload.start_date)
        : current.start_date;

      const endDateRaw = payload.endDate !== undefined || payload.end_date !== undefined
        ? (payload.endDate ?? payload.end_date)
        : current.end_date;

      const description = payload.description !== undefined
        ? (payload.description ? String(payload.description).trim() : null)
        : current.description;

      const budgetNotes = payload.budgetNotes !== undefined || payload.budget_notes !== undefined
        ? (payload.budgetNotes ?? payload.budget_notes ? String(payload.budgetNotes ?? payload.budget_notes).trim() : null)
        : current.budget_notes;

      if (!tripName) {
        set.status = 400;
        return { status: "error", message: "Nama perjalanan wajib diisi." };
      }
      if (tripName.length < 2 || tripName.length > 100) {
        set.status = 400;
        return { status: "error", message: "Nama perjalanan harus memiliki panjang 2 hingga 100 karakter." };
      }

      if (!destination) {
        set.status = 400;
        return { status: "error", message: "Destinasi utama wajib diisi." };
      }
      if (destination.length < 2 || destination.length > 100) {
        set.status = 400;
        return { status: "error", message: "Destinasi utama harus memiliki panjang 2 hingga 100 karakter." };
      }

      if (tripType !== "solo" && tripType !== "group") {
        set.status = 400;
        return { status: "error", message: "Jenis perjalanan harus berupa 'solo' atau 'group'." };
      }

      const sDate = new Date(startDateRaw);
      const eDate = new Date(endDateRaw);
      if (isNaN(sDate.getTime()) || isNaN(eDate.getTime())) {
        set.status = 400;
        return { status: "error", message: "Format tanggal tidak valid." };
      }

      const sIso = String(startDateRaw).includes("T") ? sDate.toISOString().split("T")[0] : String(startDateRaw).split("T")[0];
      const eIso = String(endDateRaw).includes("T") ? eDate.toISOString().split("T")[0] : String(endDateRaw).split("T")[0];

      if (eIso < sIso) {
        set.status = 400;
        return { status: "error", message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." };
      }

      if (description && description.length > 1000) {
        set.status = 400;
        return { status: "error", message: "Deskripsi maksimal 1000 karakter." };
      }

      if (budgetNotes && budgetNotes.length > 500) {
        set.status = 400;
        return { status: "error", message: "Catatan patungan anggaran maksimal 500 karakter." };
      }

      try {
        const [updatedTrip] = await sql`
          UPDATE trips
          SET
            trip_name = ${tripName},
            destination = ${destination},
            trip_type = ${tripType},
            start_date = ${sIso},
            end_date = ${eIso},
            description = ${description},
            budget_notes = ${budgetNotes},
            updated_at = NOW()
          WHERE id = ${id} AND user_id = ${session.userId}
          RETURNING id, trip_code, trip_name, destination, trip_type,
                    start_date, end_date, description, budget_notes, created_at, updated_at
        `;

        return {
          status: "success",
          message: "Perjalanan berhasil diperbarui.",
          data: updatedTrip,
        };
      } catch (err: any) {
        console.error("[Update Trip Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat memperbarui perjalanan.",
        };
      }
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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(id)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    const existingTrips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${id}
      LIMIT 1
    `;

    if (existingTrips.length === 0 || existingTrips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    try {
      await sql.begin(async (tx) => {
        // Due to CASCADE foreign keys on itineraries, transportations, checklists,
        // budget_categories, expenses, and trip_members, this cleanly deletes all related items.
        await tx`
          DELETE FROM trips
          WHERE id = ${id} AND user_id = ${session.userId}
        `;
      });

      return {
        status: "success",
        message: "Perjalanan berhasil dihapus secara permanen.",
      };
    } catch (err: any) {
      console.error("[Delete Trip Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus perjalanan.",
      };
    }
  })

  // ── Trip Member Management Endpoints (Admin/Owner) ──────────────────────────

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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id FROM trips WHERE id = ${tripId} LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const members = await sql`
      SELECT id, trip_id, user_id, name, member_code, role, status, joined_at, created_at
      FROM trip_members
      WHERE trip_id = ${tripId}
      ORDER BY role ASC, created_at ASC
    `;

    return {
      status: "success",
      count: members.length,
      data: members,
    };
  })

  // POST /trips/:id/members - Add new member to an existing trip (owner only)
  .post("/trips/:id/members", async ({ params: { id: tripId }, headers, body, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id FROM trips WHERE id = ${tripId} LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const payload = (body as Record<string, any>) || {};
    const name = payload.name ? String(payload.name).trim() : "";

    if (!name) {
      set.status = 400;
      return {
        status: "error",
        message: "Nama anggota wajib diisi.",
      };
    }

    if (name.length < 2 || name.length > 100) {
      set.status = 400;
      return {
        status: "error",
        message: "Nama anggota harus memiliki panjang 2 hingga 100 karakter.",
      };
    }

    if (name.toLowerCase() === (session.name || "").trim().toLowerCase()) {
      set.status = 400;
      return {
        status: "error",
        message: "Pembuat perjalanan (admin) sudah terdaftar sebagai peserta trip ini.",
      };
    }

    try {
      const memberCode = await generateUniqueMemberCode(sql);
      const [newMember] = await sql`
        INSERT INTO trip_members (trip_id, name, member_code, role, status, joined_at, created_at, updated_at)
        VALUES (${tripId}, ${name}, ${memberCode}, 'member', 'active', NOW(), NOW(), NOW())
        RETURNING id, trip_id, name, member_code, role, status, created_at
      `;

      set.status = 201;
      return {
        status: "success",
        message: "Anggota perjalanan berhasil ditambahkan.",
        data: newMember,
      };
    } catch (err: any) {
      console.error("[Add Member Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menambahkan anggota perjalanan.",
      };
    }
  })

  // PATCH /trips/:id/members/:memberId - Update member (name, status) (owner only)
  .patch("/trips/:id/members/:memberId", async ({ params: { id: tripId, memberId }, headers, body, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(memberId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Data anggota tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id FROM trips WHERE id = ${tripId} LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const existingMember = await sql`
      SELECT id, trip_id, user_id, name, member_code, role, status
      FROM trip_members
      WHERE id = ${memberId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (existingMember.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Anggota tidak ditemukan pada perjalanan ini.",
      };
    }

    const current = existingMember[0];
    const payload = (body as Record<string, any>) || {};

    let newName = current.name;
    if (payload.name !== undefined) {
      const trimmed = String(payload.name).trim();
      if (!trimmed || trimmed.length < 2 || trimmed.length > 100) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama anggota harus memiliki panjang 2 hingga 100 karakter.",
        };
      }
      newName = trimmed;
    }

    let newStatus = current.status;
    if (payload.status !== undefined) {
      const s = String(payload.status).trim().toLowerCase();
      if (s !== "active" && s !== "inactive") {
        set.status = 400;
        return {
          status: "error",
          message: "Status anggota harus berupa 'active' atau 'inactive'.",
        };
      }
      newStatus = s;
    }

    try {
      const [updated] = await sql`
        UPDATE trip_members
        SET name = ${newName}, status = ${newStatus}, updated_at = NOW()
        WHERE id = ${memberId} AND trip_id = ${tripId}
        RETURNING id, trip_id, user_id, name, member_code, role, status, updated_at
      `;

      return {
        status: "success",
        message: "Data anggota berhasil diperbarui.",
        data: updated,
      };
    } catch (err: any) {
      console.error("[Update Member Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memperbarui data anggota.",
      };
    }
  })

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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(memberId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Data anggota tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id FROM trips WHERE id = ${tripId} LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const existingMember = await sql`
      SELECT id, trip_id, user_id, role
      FROM trip_members
      WHERE id = ${memberId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (existingMember.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Anggota tidak ditemukan.",
      };
    }

    // Cannot delete the trip owner / admin
    if (existingMember[0].role === "admin" && existingMember[0].user_id === session.userId) {
      set.status = 400;
      return {
        status: "error",
        message: "Pembuat perjalanan (admin) tidak dapat dihapus dari daftar anggota.",
      };
    }

    try {
      await sql`
        DELETE FROM trip_members
        WHERE id = ${memberId} AND trip_id = ${tripId}
      `;

      return {
        status: "success",
        message: "Anggota berhasil dihapus dari perjalanan.",
      };
    } catch (err: any) {
      console.error("[Delete Member Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus anggota.",
      };
    }
  })

  // ── Itinerary Management Endpoints ──────────────────────────────────────────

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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const itineraries = await sql`
      SELECT id, trip_id, date, time, activity, location, description
      FROM itineraries
      WHERE trip_id = ${tripId}
      ORDER BY date ASC, time ASC NULLS LAST, id ASC
    `;

    return {
      status: "success",
      count: itineraries.length,
      data: itineraries,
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

      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      if (!uuidRegex.test(tripId)) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan.",
        };
      }

      // Verify trip ownership and get valid date range
      const trips = await sql`
        SELECT id, user_id, start_date, end_date
        FROM trips
        WHERE id = ${tripId}
        LIMIT 1
      `;

      if (trips.length === 0 || trips[0].user_id !== session.userId) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
        };
      }

      const trip = trips[0];
      const payload = (body as Record<string, any>) || {};

      const activity = payload.activity ? String(payload.activity).trim() : "";
      const dateRaw = payload.date;
      const timeRaw =
        payload.time !== undefined && payload.time !== null && String(payload.time).trim() !== ""
          ? String(payload.time).trim()
          : null;
      const location =
        payload.location !== undefined && payload.location !== null && String(payload.location).trim() !== ""
          ? String(payload.location).trim()
          : null;
      const description =
        payload.description !== undefined && payload.description !== null && String(payload.description).trim() !== ""
          ? String(payload.description).trim()
          : null;

      if (!activity) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama aktivitas wajib diisi.",
        };
      }

      if (activity.length > 255) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama aktivitas maksimal 255 karakter.",
        };
      }

      if (!dateRaw) {
        set.status = 400;
        return {
          status: "error",
          message: "Tanggal agenda wajib diisi.",
        };
      }

      const dateObj = new Date(dateRaw);
      if (isNaN(dateObj.getTime())) {
        set.status = 400;
        return {
          status: "error",
          message: "Format tanggal tidak valid.",
        };
      }

      const dateIso = String(dateRaw).includes("T")
        ? dateObj.toISOString().split("T")[0]
        : String(dateRaw).split("T")[0];

      const tripStartIso =
        typeof trip.start_date === "string"
          ? trip.start_date
          : new Date(trip.start_date).toISOString().split("T")[0];
      const tripEndIso =
        typeof trip.end_date === "string"
          ? trip.end_date
          : new Date(trip.end_date).toISOString().split("T")[0];

      if (dateIso < tripStartIso || dateIso > tripEndIso) {
        set.status = 400;
        return {
          status: "error",
          message: `Tanggal agenda (${dateIso}) harus berada dalam rentang tanggal perjalanan (${tripStartIso} s.d. ${tripEndIso}).`,
        };
      }

      if (timeRaw) {
        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;
        if (!timeRegex.test(timeRaw)) {
          set.status = 400;
          return {
            status: "error",
            message: "Format waktu tidak valid (contoh: 09:00 atau 14:30).",
          };
        }
      }

      if (location && location.length > 255) {
        set.status = 400;
        return {
          status: "error",
          message: "Lokasi maksimal 255 karakter.",
        };
      }

      if (description && description.length > 1000) {
        set.status = 400;
        return {
          status: "error",
          message: "Deskripsi maksimal 1000 karakter.",
        };
      }

      try {
        const [newItin] = await sql`
          INSERT INTO itineraries (
            trip_id, date, time, activity, location, description
          )
          VALUES (
            ${tripId}, ${dateIso}, ${timeRaw}, ${activity}, ${location}, ${description}
          )
          RETURNING id, trip_id, date, time, activity, location, description
        `;

        set.status = 201;
        return {
          status: "success",
          message: "Agenda berhasil ditambahkan.",
          data: newItin,
        };
      } catch (err: any) {
        console.error("[Create Itinerary Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat menyimpan agenda.",
        };
      }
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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(itineraryId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Agenda tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const itineraries = await sql`
      SELECT id, trip_id, date, time, activity, location, description
      FROM itineraries
      WHERE id = ${itineraryId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (itineraries.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Agenda tidak ditemukan.",
      };
    }

    return {
      status: "success",
      data: itineraries[0],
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

      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      if (!uuidRegex.test(tripId) || !uuidRegex.test(itineraryId)) {
        set.status = 404;
        return {
          status: "error",
          message: "Agenda tidak ditemukan.",
        };
      }

      // Verify trip ownership
      const trips = await sql`
        SELECT id, user_id, start_date, end_date
        FROM trips
        WHERE id = ${tripId}
        LIMIT 1
      `;

      if (trips.length === 0 || trips[0].user_id !== session.userId) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
        };
      }

      const trip = trips[0];

      // Verify itinerary exists in trip
      const existingItin = await sql`
        SELECT id, trip_id, date, time, activity, location, description
        FROM itineraries
        WHERE id = ${itineraryId} AND trip_id = ${tripId}
        LIMIT 1
      `;

      if (existingItin.length === 0) {
        set.status = 404;
        return {
          status: "error",
          message: "Agenda tidak ditemukan.",
        };
      }

      const current = existingItin[0];
      const payload = (body as Record<string, any>) || {};

      // Ignore client trying to change id, trip_id, or ownership
      const activityVal =
        payload.activity !== undefined
          ? String(payload.activity).trim()
          : current.activity;

      if (!activityVal) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama aktivitas wajib diisi.",
        };
      }

      if (activityVal.length > 255) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama aktivitas maksimal 255 karakter.",
        };
      }

      let dateIso =
        current.date instanceof Date
          ? current.date.toISOString().split("T")[0]
          : String(current.date).split("T")[0];

      if (payload.date !== undefined) {
        const dateRaw = payload.date;
        const dateObj = new Date(dateRaw);
        if (!dateRaw || isNaN(dateObj.getTime())) {
          set.status = 400;
          return {
            status: "error",
            message: "Format tanggal tidak valid.",
          };
        }
        dateIso = String(dateRaw).includes("T")
          ? dateObj.toISOString().split("T")[0]
          : String(dateRaw).split("T")[0];
      }

      // Validate date range against trip dates
      const tripStartIso =
        typeof trip.start_date === "string"
          ? trip.start_date
          : new Date(trip.start_date).toISOString().split("T")[0];
      const tripEndIso =
        typeof trip.end_date === "string"
          ? trip.end_date
          : new Date(trip.end_date).toISOString().split("T")[0];

      if (dateIso < tripStartIso || dateIso > tripEndIso) {
        set.status = 400;
        return {
          status: "error",
          message: `Tanggal agenda (${dateIso}) harus berada dalam rentang tanggal perjalanan (${tripStartIso} s.d. ${tripEndIso}).`,
        };
      }

      let timeVal = current.time;
      if (payload.time !== undefined) {
        if (payload.time === null || String(payload.time).trim() === "") {
          timeVal = null;
        } else {
          const trimmedTime = String(payload.time).trim();
          const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;
          if (!timeRegex.test(trimmedTime)) {
            set.status = 400;
            return {
              status: "error",
              message: "Format waktu tidak valid (contoh: 09:00 atau 14:30).",
            };
          }
          timeVal = trimmedTime;
        }
      }

      let locationVal = current.location;
      if (payload.location !== undefined) {
        locationVal =
          payload.location !== null && String(payload.location).trim() !== ""
            ? String(payload.location).trim()
            : null;
        if (locationVal && locationVal.length > 255) {
          set.status = 400;
          return {
            status: "error",
            message: "Lokasi maksimal 255 karakter.",
          };
        }
      }

      let descriptionVal = current.description;
      if (payload.description !== undefined) {
        descriptionVal =
          payload.description !== null && String(payload.description).trim() !== ""
            ? String(payload.description).trim()
            : null;
        if (descriptionVal && descriptionVal.length > 1000) {
          set.status = 400;
          return {
            status: "error",
            message: "Deskripsi maksimal 1000 karakter.",
          };
        }
      }

      try {
        const [updatedItin] = await sql`
          UPDATE itineraries
          SET
            date = ${dateIso},
            time = ${timeVal},
            activity = ${activityVal},
            location = ${locationVal},
            description = ${descriptionVal}
          WHERE id = ${itineraryId} AND trip_id = ${tripId}
          RETURNING id, trip_id, date, time, activity, location, description
        `;

        return {
          status: "success",
          message: "Agenda berhasil diperbarui.",
          data: updatedItin,
        };
      } catch (err: any) {
        console.error("[Update Itinerary Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat memperbarui agenda.",
        };
      }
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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(itineraryId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Agenda tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const existingItin = await sql`
      SELECT id
      FROM itineraries
      WHERE id = ${itineraryId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (existingItin.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Agenda tidak ditemukan.",
      };
    }

    try {
      await sql`
        DELETE FROM itineraries
        WHERE id = ${itineraryId} AND trip_id = ${tripId}
      `;

      return {
        status: "success",
        message: "Agenda berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Itinerary Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus agenda.",
      };
    }
  })

  // ── TRANSPORTATIONS ENDPOINTS ──────────────────────────────────────────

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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    try {
      const transportations = await sql`
        SELECT
          t.id,
          t.trip_id,
          t.master_transportation_type_id,
          mtt.name AS type,
          mtt.name AS master_type_name,
          mtt.icon AS master_type_icon,
          mtt.is_active AS master_type_is_active,
          t.provider,
          t.departure,
          t.destination,
          t.departure_time,
          t.arrival_time,
          t.description
        FROM transportations t
        JOIN master_transportation_types mtt ON mtt.id = t.master_transportation_type_id
        WHERE t.trip_id = ${tripId}
        ORDER BY t.departure_time ASC NULLS LAST, t.id ASC
      `;

      return {
        status: "success",
        count: transportations.length,
        data: transportations,
      };
    } catch (err: any) {
      console.error("[Get Transportations Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memuat daftar transportasi.",
      };
    }
  })

  // POST /trips/:id/transportations - Add transportation (owner only)
  .post("/trips/:id/transportations", async ({ params: { id: tripId }, headers, body, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const payload = (body as Record<string, any>) || {};

    let masterTypeId: number | null = null;
    if (payload.master_transportation_type_id !== undefined && payload.master_transportation_type_id !== null) {
      const parsed = parseInt(String(payload.master_transportation_type_id), 10);
      if (!isNaN(parsed) && parsed > 0) {
        masterTypeId = parsed;
      }
    }

    let masterTypeRecord: any = null;
    if (masterTypeId !== null) {
      const [mt] = await sql`
        SELECT id, name, icon, is_active FROM master_transportation_types WHERE id = ${masterTypeId} LIMIT 1
      `;
      if (!mt) {
        set.status = 400;
        return {
          status: "error",
          message: "Jenis transportasi master tidak ditemukan.",
        };
      }
      if (!mt.is_active) {
        set.status = 400;
        return {
          status: "error",
          message: "Jenis transportasi master yang dipilih sedang nonaktif.",
        };
      }
      masterTypeRecord = mt;
    } else if (payload.type) {
      const typeStr = String(payload.type).trim();
      const [mt] = await sql`
        SELECT id, name, icon, is_active FROM master_transportation_types
        WHERE (
          LOWER(name) = LOWER(${typeStr})
          OR (LOWER(${typeStr}) = 'flight' AND LOWER(name) LIKE '%pesawat%')
          OR (LOWER(${typeStr}) = 'train' AND LOWER(name) LIKE '%kereta%')
          OR (LOWER(${typeStr}) = 'car' AND LOWER(name) LIKE '%mobil%')
          OR (LOWER(${typeStr}) = 'bus' AND LOWER(name) LIKE '%bus%')
          OR (LOWER(${typeStr}) = 'ferry' AND LOWER(name) LIKE '%kapal%')
          OR (LOWER(${typeStr}) = 'motorbike' AND LOWER(name) LIKE '%motor%')
          OR (LOWER(${typeStr}) = 'other' AND LOWER(name) LIKE '%lainnya%')
        ) AND is_active = true
        ORDER BY sort_order ASC
        LIMIT 1
      `;
      if (mt) {
        masterTypeRecord = mt;
        masterTypeId = mt.id;
      }
    }

    if (!masterTypeRecord || masterTypeId === null) {
      set.status = 400;
      return {
        status: "error",
        message: "Jenis transportasi master wajib dipilih dan harus dalam status aktif.",
      };
    }

    const type = masterTypeRecord.name;
    const provider =
      payload.provider !== undefined && payload.provider !== null && String(payload.provider).trim() !== ""
        ? String(payload.provider).trim()
        : null;
    const departure =
      payload.departure !== undefined && payload.departure !== null && String(payload.departure).trim() !== ""
        ? String(payload.departure).trim()
        : null;
    const destination =
      payload.destination !== undefined && payload.destination !== null && String(payload.destination).trim() !== ""
        ? String(payload.destination).trim()
        : null;
    const description =
      payload.description !== undefined && payload.description !== null && String(payload.description).trim() !== ""
        ? String(payload.description).trim()
        : null;

    if (provider && provider.length > 255) {
      set.status = 400;
      return {
        status: "error",
        message: "Nama armada/penyedia maksimal 255 karakter.",
      };
    }

    if (departure && departure.length > 255) {
      set.status = 400;
      return {
        status: "error",
        message: "Lokasi keberangkatan maksimal 255 karakter.",
      };
    }

    if (destination && destination.length > 255) {
      set.status = 400;
      return {
        status: "error",
        message: "Lokasi tujuan maksimal 255 karakter.",
      };
    }

    if (description && description.length > 1000) {
      set.status = 400;
      return {
        status: "error",
        message: "Catatan rincian maksimal 1000 karakter.",
      };
    }

    let depTimeVal: Date | null = null;
    if (payload.departure_time !== undefined && payload.departure_time !== null && String(payload.departure_time).trim() !== "") {
      const depDate = new Date(payload.departure_time);
      if (isNaN(depDate.getTime())) {
        set.status = 400;
        return {
          status: "error",
          message: "Format waktu keberangkatan tidak valid.",
        };
      }
      depTimeVal = depDate;
    }

    let arrTimeVal: Date | null = null;
    if (payload.arrival_time !== undefined && payload.arrival_time !== null && String(payload.arrival_time).trim() !== "") {
      const arrDate = new Date(payload.arrival_time);
      if (isNaN(arrDate.getTime())) {
        set.status = 400;
        return {
          status: "error",
          message: "Format waktu kedatangan tidak valid.",
        };
      }
      arrTimeVal = arrDate;
    }

    if (depTimeVal && arrTimeVal && arrTimeVal < depTimeVal) {
      set.status = 400;
      return {
        status: "error",
        message: "Waktu kedatangan tidak boleh lebih awal dari waktu keberangkatan.",
      };
    }

    try {
      const [newTransport] = await sql`
        INSERT INTO transportations (
          trip_id, master_transportation_type_id, type, provider, departure, destination, departure_time, arrival_time, description
        )
        VALUES (
          ${tripId}, ${masterTypeId}, ${type}, ${provider}, ${departure}, ${destination}, ${depTimeVal}, ${arrTimeVal}, ${description}
        )
        RETURNING id, trip_id, master_transportation_type_id, type, provider, departure, destination, departure_time, arrival_time, description
      `;

      set.status = 201;
      return {
        status: "success",
        message: "Transportasi berhasil ditambahkan.",
        data: {
          ...newTransport,
          master_type_name: masterTypeRecord.name,
          master_type_icon: masterTypeRecord.icon,
          master_type_is_active: masterTypeRecord.is_active,
        },
      };
    } catch (err: any) {
      console.error("[Create Transportation Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menyimpan transportasi.",
      };
    }
  })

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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(transportationId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Transportasi tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const transportations = await sql`
      SELECT
        t.id,
        t.trip_id,
        t.master_transportation_type_id,
        mtt.name AS type,
        mtt.name AS master_type_name,
        mtt.icon AS master_type_icon,
        mtt.is_active AS master_type_is_active,
        t.provider,
        t.departure,
        t.destination,
        t.departure_time,
        t.arrival_time,
        t.description
      FROM transportations t
      JOIN master_transportation_types mtt ON mtt.id = t.master_transportation_type_id
      WHERE t.id = ${transportationId} AND t.trip_id = ${tripId}
      LIMIT 1
    `;

    if (transportations.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Transportasi tidak ditemukan.",
      };
    }

    return {
      status: "success",
      data: transportations[0],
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

      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      if (!uuidRegex.test(tripId) || !uuidRegex.test(transportationId)) {
        set.status = 404;
        return {
          status: "error",
          message: "Transportasi tidak ditemukan.",
        };
      }

      // Verify trip ownership
      const trips = await sql`
        SELECT id, user_id
        FROM trips
        WHERE id = ${tripId}
        LIMIT 1
      `;

      if (trips.length === 0 || trips[0].user_id !== session.userId) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
        };
      }

      const existingTrans = await sql`
        SELECT
          t.id, t.trip_id, t.master_transportation_type_id, t.type, t.provider,
          t.departure, t.destination, t.departure_time, t.arrival_time, t.description,
          mtt.name AS master_type_name, mtt.icon AS master_type_icon, mtt.is_active AS master_type_is_active
        FROM transportations t
        JOIN master_transportation_types mtt ON mtt.id = t.master_transportation_type_id
        WHERE t.id = ${transportationId} AND t.trip_id = ${tripId}
        LIMIT 1
      `;

      if (existingTrans.length === 0) {
        set.status = 404;
        return {
          status: "error",
          message: "Transportasi tidak ditemukan.",
        };
      }

      const current = existingTrans[0];
      const payload = (body as Record<string, any>) || {};

      let masterTypeId = current.master_transportation_type_id;
      let masterTypeName = current.master_type_name;
      let masterTypeRecord: any = {
        name: current.master_type_name,
        icon: current.master_type_icon,
        is_active: current.master_type_is_active,
      };

      if (payload.master_transportation_type_id !== undefined && payload.master_transportation_type_id !== null) {
        const parsed = parseInt(String(payload.master_transportation_type_id), 10);
        if (isNaN(parsed) || parsed <= 0) {
          set.status = 400;
          return {
            status: "error",
            message: "ID jenis transportasi master tidak valid.",
          };
        }
        const [mt] = await sql`
          SELECT id, name, icon, is_active FROM master_transportation_types WHERE id = ${parsed} LIMIT 1
        `;
        if (!mt) {
          set.status = 400;
          return {
            status: "error",
            message: "Jenis transportasi master tidak ditemukan.",
          };
        }
        // If changed to another master type, it must be active
        if (parsed !== current.master_transportation_type_id && !mt.is_active) {
          set.status = 400;
          return {
            status: "error",
            message: "Jenis transportasi master yang dipilih sedang nonaktif.",
          };
        }
        masterTypeId = parsed;
        masterTypeName = mt.name;
        masterTypeRecord = mt;
      } else if (payload.type !== undefined) {
        const typeStr = String(payload.type).trim();
        const [mt] = await sql`
          SELECT id, name, icon, is_active FROM master_transportation_types
          WHERE (
            LOWER(name) = LOWER(${typeStr})
            OR (LOWER(${typeStr}) = 'flight' AND LOWER(name) LIKE '%pesawat%')
            OR (LOWER(${typeStr}) = 'train' AND LOWER(name) LIKE '%kereta%')
            OR (LOWER(${typeStr}) = 'car' AND LOWER(name) LIKE '%mobil%')
            OR (LOWER(${typeStr}) = 'bus' AND LOWER(name) LIKE '%bus%')
            OR (LOWER(${typeStr}) = 'ferry' AND LOWER(name) LIKE '%kapal%')
            OR (LOWER(${typeStr}) = 'motorbike' AND LOWER(name) LIKE '%motor%')
            OR (LOWER(${typeStr}) = 'other' AND LOWER(name) LIKE '%lainnya%')
          )
          ORDER BY sort_order ASC
          LIMIT 1
        `;
        if (mt) {
          if (mt.id !== current.master_transportation_type_id && !mt.is_active) {
            set.status = 400;
            return {
              status: "error",
              message: "Jenis transportasi master yang dipilih sedang nonaktif.",
            };
          }
          masterTypeId = mt.id;
          masterTypeName = mt.name;
          masterTypeRecord = mt;
        }
      }

      let typeVal = masterTypeName;

      let providerVal = current.provider;
      if (payload.provider !== undefined) {
        providerVal =
          payload.provider !== null && String(payload.provider).trim() !== ""
            ? String(payload.provider).trim()
            : null;
        if (providerVal && providerVal.length > 255) {
          set.status = 400;
          return {
            status: "error",
            message: "Nama armada/penyedia maksimal 255 karakter.",
          };
        }
      }

      let departureVal = current.departure;
      if (payload.departure !== undefined) {
        departureVal =
          payload.departure !== null && String(payload.departure).trim() !== ""
            ? String(payload.departure).trim()
            : null;
        if (departureVal && departureVal.length > 255) {
          set.status = 400;
          return {
            status: "error",
            message: "Lokasi keberangkatan maksimal 255 karakter.",
          };
        }
      }

      let destinationVal = current.destination;
      if (payload.destination !== undefined) {
        destinationVal =
          payload.destination !== null && String(payload.destination).trim() !== ""
            ? String(payload.destination).trim()
            : null;
        if (destinationVal && destinationVal.length > 255) {
          set.status = 400;
          return {
            status: "error",
            message: "Lokasi tujuan maksimal 255 karakter.",
          };
        }
      }

      let descriptionVal = current.description;
      if (payload.description !== undefined) {
        descriptionVal =
          payload.description !== null && String(payload.description).trim() !== ""
            ? String(payload.description).trim()
            : null;
        if (descriptionVal && descriptionVal.length > 1000) {
          set.status = 400;
          return {
            status: "error",
            message: "Catatan rincian maksimal 1000 karakter.",
          };
        }
      }

      let depTimeVal = current.departure_time;
      if (payload.departure_time !== undefined) {
        if (payload.departure_time === null || String(payload.departure_time).trim() === "") {
          depTimeVal = null;
        } else {
          const depDate = new Date(payload.departure_time);
          if (isNaN(depDate.getTime())) {
            set.status = 400;
            return {
              status: "error",
              message: "Format waktu keberangkatan tidak valid.",
            };
          }
          depTimeVal = depDate;
        }
      }

      let arrTimeVal = current.arrival_time;
      if (payload.arrival_time !== undefined) {
        if (payload.arrival_time === null || String(payload.arrival_time).trim() === "") {
          arrTimeVal = null;
        } else {
          const arrDate = new Date(payload.arrival_time);
          if (isNaN(arrDate.getTime())) {
            set.status = 400;
            return {
              status: "error",
              message: "Format waktu kedatangan tidak valid.",
            };
          }
          arrTimeVal = arrDate;
        }
      }

      if (depTimeVal && arrTimeVal && new Date(arrTimeVal) < new Date(depTimeVal)) {
        set.status = 400;
        return {
          status: "error",
          message: "Waktu kedatangan tidak boleh lebih awal dari waktu keberangkatan.",
        };
      }

      try {
        const [updatedTransport] = await sql`
          UPDATE transportations
          SET
            master_transportation_type_id = ${masterTypeId},
            type = ${typeVal},
            provider = ${providerVal},
            departure = ${departureVal},
            destination = ${destinationVal},
            departure_time = ${depTimeVal},
            arrival_time = ${arrTimeVal},
            description = ${descriptionVal}
          WHERE id = ${transportationId} AND trip_id = ${tripId}
          RETURNING id, trip_id, master_transportation_type_id, type, provider, departure, destination, departure_time, arrival_time, description
        `;

        return {
          status: "success",
          message: "Transportasi berhasil diperbarui.",
          data: {
            ...updatedTransport,
            master_type_name: masterTypeRecord.name,
            master_type_icon: masterTypeRecord.icon,
            master_type_is_active: masterTypeRecord.is_active,
          },
        };
      } catch (err: any) {
        console.error("[Update Transportation Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat memperbarui transportasi.",
        };
      }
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

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(transportationId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Transportasi tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const existingTrans = await sql`
      SELECT id
      FROM transportations
      WHERE id = ${transportationId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (existingTrans.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Transportasi tidak ditemukan.",
      };
    }

    try {
      await sql`
        DELETE FROM transportations
        WHERE id = ${transportationId} AND trip_id = ${tripId}
      `;

      return {
        status: "success",
        message: "Transportasi berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Transportation Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus transportasi.",
      };
    }
  })

  // ── BUDGET & EXPENSES ENDPOINTS ────────────────────────────────────────

  // GET /trips/:id/budget-categories - List categories for trip (owner only)
  .get("/trips/:id/budget-categories", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    try {
      const categories = await sql`
        SELECT 
          bc.id, 
          bc.trip_id, 
          bc.master_budget_category_id,
          mbc.name,
          mbc.name AS category_name,
          mbc.is_active AS master_category_is_active,
          bc.notes,
          bc.allocated_amount::numeric::float8 AS allocated_amount
        FROM budget_categories bc
        JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
        WHERE bc.trip_id = ${tripId}
        ORDER BY mbc.sort_order ASC, bc.id ASC
      `;

      return {
        status: "success",
        count: categories.length,
        data: categories,
      };
    } catch (err: any) {
      console.error("[Get Budget Categories Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memuat kategori anggaran.",
      };
    }
  })

  // POST /trips/:id/budget-categories - Create budget category (owner only)
  .post("/trips/:id/budget-categories", async ({ params: { id: tripId }, headers, body, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const payload = (body as Record<string, any>) || {};

    let masterCatId: number | null = null;
    if (payload.master_budget_category_id !== undefined && payload.master_budget_category_id !== null) {
      const parsed = parseInt(String(payload.master_budget_category_id), 10);
      if (!isNaN(parsed) && parsed > 0) {
        masterCatId = parsed;
      }
    }

    let masterCatRecord: any = null;
    if (masterCatId !== null) {
      const [mc] = await sql`
        SELECT id, name, is_active FROM master_budget_categories WHERE id = ${masterCatId} LIMIT 1
      `;
      if (!mc) {
        set.status = 400;
        return {
          status: "error",
          message: "Kategori anggaran master tidak ditemukan.",
        };
      }
      if (!mc.is_active) {
        set.status = 400;
        return {
          status: "error",
          message: "Kategori anggaran master yang dipilih sedang nonaktif.",
        };
      }
      masterCatRecord = mc;
    } else if (payload.name || payload.category_name) {
      const nameStr = String(payload.name || payload.category_name).trim();
      const [mc] = await sql`
        SELECT id, name, is_active FROM master_budget_categories
        WHERE (
          LOWER(name) = LOWER(${nameStr})
          OR (LOWER(${nameStr}) LIKE '%tiket%' AND LOWER(name) LIKE '%tiket%')
          OR (LOWER(${nameStr}) LIKE '%hotel%' AND LOWER(name) LIKE '%akomodasi%')
          OR (LOWER(${nameStr}) LIKE '%penginapan%' AND LOWER(name) LIKE '%akomodasi%')
          OR (LOWER(${nameStr}) LIKE '%kuliner%' AND LOWER(name) LIKE '%makanan%')
          OR (LOWER(${nameStr}) LIKE '%makan%' AND LOWER(name) LIKE '%makanan%')
          OR (LOWER(${nameStr}) LIKE '%konsumsi%' AND LOWER(name) LIKE '%makanan%')
          OR (LOWER(${nameStr}) LIKE '%transport%' AND LOWER(name) LIKE '%transportasi%')
          OR (LOWER(${nameStr}) LIKE '%oleh%' AND LOWER(name) LIKE '%belanja%')
          OR (LOWER(${nameStr}) LIKE '%belanja%' AND LOWER(name) LIKE '%belanja%')
          OR (LOWER(${nameStr}) LIKE '%hiburan%' AND LOWER(name) LIKE '%hiburan%')
        ) AND is_active = true
        ORDER BY sort_order ASC
        LIMIT 1
      `;
      if (mc) {
        masterCatRecord = mc;
        masterCatId = mc.id;
      }
    }

    if (!masterCatRecord || masterCatId === null) {
      set.status = 400;
      return {
        status: "error",
        message: "Kategori anggaran master wajib dipilih dan harus dalam status aktif.",
      };
    }

    // Check duplicate master category in trip
    const existing = await sql`
      SELECT id FROM budget_categories
      WHERE trip_id = ${tripId} AND master_budget_category_id = ${masterCatId}
      LIMIT 1
    `;

    if (existing.length > 0) {
      set.status = 400;
      return {
        status: "error",
        message: `Kategori anggaran '${masterCatRecord.name}' sudah ada pada perjalanan ini.`,
      };
    }

    const name = masterCatRecord.name;
    const allocatedRaw = payload.allocated_amount;
    const notes = payload.notes !== undefined ? (payload.notes ? String(payload.notes).trim() : null) : null;

    if (notes && notes.length > 500) {
      set.status = 400;
      return {
        status: "error",
        message: "Catatan kategori maksimal 500 karakter.",
      };
    }

    if (allocatedRaw === undefined || allocatedRaw === null || String(allocatedRaw).trim() === "") {
      set.status = 400;
      return {
        status: "error",
        message: "Alokasi anggaran wajib diisi.",
      };
    }

    const allocatedAmount = Number(allocatedRaw);
    if (isNaN(allocatedAmount) || allocatedAmount < 0) {
      set.status = 400;
      return {
        status: "error",
        message: "Alokasi anggaran harus berupa angka positif atau nol.",
      };
    }

    if (allocatedAmount > 999999999999.99) {
      set.status = 400;
      return {
        status: "error",
        message: "Alokasi anggaran melebihi batas maksimal.",
      };
    }

    try {
      const [newCategory] = await sql`
        INSERT INTO budget_categories (trip_id, master_budget_category_id, name, allocated_amount, notes)
        VALUES (${tripId}, ${masterCatId}, ${name}, ${allocatedAmount}, ${notes})
        RETURNING id, trip_id, master_budget_category_id, name, notes, allocated_amount::numeric::float8 AS allocated_amount
      `;

      set.status = 201;
      return {
        status: "success",
        message: "Kategori anggaran berhasil ditambahkan.",
        data: {
          ...newCategory,
          category_name: newCategory.name,
          master_category_is_active: masterCatRecord.is_active,
          notes: newCategory.notes || null,
          spent_amount: 0,
          expense_count: 0,
        },
      };
    } catch (err: any) {
      console.error("[Create Budget Category Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menyimpan kategori anggaran.",
      };
    }
  })

  // GET /trips/:id/budget-categories/:categoryId - Detail category (owner only)
  .get("/trips/:id/budget-categories/:categoryId", async ({ params: { id: tripId, categoryId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(categoryId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Kategori anggaran tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const categories = await sql`
      SELECT 
        bc.id, 
        bc.trip_id, 
        bc.master_budget_category_id,
        mbc.name,
        mbc.name AS category_name,
        mbc.is_active AS master_category_is_active,
        bc.notes,
        bc.allocated_amount::numeric::float8 AS allocated_amount
      FROM budget_categories bc
      JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
      WHERE bc.id = ${categoryId} AND bc.trip_id = ${tripId}
      LIMIT 1
    `;

    if (categories.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Kategori anggaran tidak ditemukan.",
      };
    }

    return {
      status: "success",
      data: categories[0],
    };
  })

  // PATCH /trips/:id/budget-categories/:categoryId - Update category (owner only)
  .patch(
    "/trips/:id/budget-categories/:categoryId",
    async ({ params: { id: tripId, categoryId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      if (!uuidRegex.test(tripId) || !uuidRegex.test(categoryId)) {
        set.status = 404;
        return {
          status: "error",
          message: "Kategori anggaran tidak ditemukan.",
        };
      }

      // Verify trip ownership
      const trips = await sql`
        SELECT id, user_id
        FROM trips
        WHERE id = ${tripId}
        LIMIT 1
      `;

      if (trips.length === 0 || trips[0].user_id !== session.userId) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
        };
      }

      const existingCat = await sql`
        SELECT
          bc.id,
          bc.master_budget_category_id,
          bc.name,
          bc.notes,
          bc.allocated_amount,
          mbc.is_active AS master_category_is_active
        FROM budget_categories bc
        JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
        WHERE bc.id = ${categoryId} AND bc.trip_id = ${tripId}
        LIMIT 1
      `;

      if (existingCat.length === 0) {
        set.status = 404;
        return {
          status: "error",
          message: "Kategori anggaran tidak ditemukan.",
        };
      }

      const current = existingCat[0];
      const payload = (body as Record<string, any>) || {};

      let masterCatId = current.master_budget_category_id;
      let masterCatName = current.name;
      let masterCatActive = current.master_category_is_active;

      if (payload.master_budget_category_id !== undefined && payload.master_budget_category_id !== null) {
        const parsed = parseInt(String(payload.master_budget_category_id), 10);
        if (isNaN(parsed) || parsed <= 0) {
          set.status = 400;
          return {
            status: "error",
            message: "ID kategori budget master tidak valid.",
          };
        }
        const [mc] = await sql`
          SELECT id, name, is_active FROM master_budget_categories WHERE id = ${parsed} LIMIT 1
        `;
        if (!mc) {
          set.status = 400;
          return {
            status: "error",
            message: "Kategori budget master tidak ditemukan.",
          };
        }
        if (parsed !== current.master_budget_category_id) {
          if (!mc.is_active) {
            set.status = 400;
            return {
              status: "error",
              message: "Kategori budget master yang dipilih sedang nonaktif.",
            };
          }
          // Duplicate check
          const dupCheck = await sql`
            SELECT id FROM budget_categories
            WHERE trip_id = ${tripId} AND master_budget_category_id = ${parsed} AND id != ${categoryId}
            LIMIT 1
          `;
          if (dupCheck.length > 0) {
            set.status = 400;
            return {
              status: "error",
              message: `Kategori anggaran '${mc.name}' sudah ada pada perjalanan ini.`,
            };
          }
        }
        masterCatId = parsed;
        masterCatName = mc.name;
        masterCatActive = mc.is_active;
      } else if (payload.name !== undefined || payload.category_name !== undefined) {
        const rawName = String(payload.name ?? payload.category_name).trim();
        const [mc] = await sql`
          SELECT id, name, is_active FROM master_budget_categories
          WHERE LOWER(name) = LOWER(${rawName})
          LIMIT 1
        `;
        if (mc) {
          if (mc.id !== current.master_budget_category_id) {
            if (!mc.is_active) {
              set.status = 400;
              return {
                status: "error",
                message: "Kategori budget master yang dipilih sedang nonaktif.",
              };
            }
            const dupCheck = await sql`
              SELECT id FROM budget_categories
              WHERE trip_id = ${tripId} AND master_budget_category_id = ${mc.id} AND id != ${categoryId}
              LIMIT 1
            `;
            if (dupCheck.length > 0) {
              set.status = 400;
              return {
                status: "error",
                message: `Kategori anggaran '${mc.name}' sudah ada pada perjalanan ini.`,
              };
            }
          }
          masterCatId = mc.id;
          masterCatName = mc.name;
          masterCatActive = mc.is_active;
        }
      }

      let notesVal = current.notes;
      if (payload.notes !== undefined) {
        notesVal = payload.notes ? String(payload.notes).trim() : null;
        if (notesVal && notesVal.length > 500) {
          set.status = 400;
          return {
            status: "error",
            message: "Catatan kategori maksimal 500 karakter.",
          };
        }
      }

      let allocatedVal = Number(current.allocated_amount);
      if (payload.allocated_amount !== undefined) {
        allocatedVal = Number(payload.allocated_amount);
        if (isNaN(allocatedVal) || allocatedVal < 0) {
          set.status = 400;
          return {
            status: "error",
            message: "Alokasi anggaran harus berupa angka positif atau nol.",
          };
        }
        if (allocatedVal > 999999999999.99) {
          set.status = 400;
          return {
            status: "error",
            message: "Alokasi anggaran melebihi batas maksimal.",
          };
        }
      }

      try {
        const [updated] = await sql`
          UPDATE budget_categories
          SET
            master_budget_category_id = ${masterCatId},
            name = ${masterCatName},
            allocated_amount = ${allocatedVal},
            notes = ${notesVal}
          WHERE id = ${categoryId} AND trip_id = ${tripId}
          RETURNING id, trip_id, master_budget_category_id, name, notes, allocated_amount::numeric::float8 AS allocated_amount
        `;

        return {
          status: "success",
          message: "Kategori anggaran berhasil diperbarui.",
          data: {
            ...updated,
            category_name: updated.name,
            master_category_is_active: masterCatActive,
            notes: updated.notes || null,
          },
        };
      } catch (err: any) {
        console.error("[Update Budget Category Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat memperbarui kategori anggaran.",
        };
      }
    }
  )

  // DELETE /trips/:id/budget-categories/:categoryId - Delete category (owner only, protected if has expenses)
  .delete("/trips/:id/budget-categories/:categoryId", async ({ params: { id: tripId, categoryId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(categoryId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Kategori anggaran tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const existingCat = await sql`
      SELECT id
      FROM budget_categories
      WHERE id = ${categoryId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (existingCat.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Kategori anggaran tidak ditemukan.",
      };
    }

    // Check if category still has associated expenses
    const [expenseCountObj] = await sql`
      SELECT COUNT(*)::int AS count
      FROM expenses
      WHERE budget_category_id = ${categoryId}
    `;

    if (expenseCountObj.count > 0) {
      set.status = 400;
      return {
        status: "error",
        message: `Kategori tidak dapat dihapus karena masih memiliki ${expenseCountObj.count} transaksi pengeluaran. Hapus atau pindahkan transaksi tersebut terlebih dahulu.`,
      };
    }

    try {
      await sql`
        DELETE FROM budget_categories
        WHERE id = ${categoryId} AND trip_id = ${tripId}
      `;

      return {
        status: "success",
        message: "Kategori anggaran berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Budget Category Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus kategori anggaran.",
      };
    }
  })

  // ── EXPENSES ENDPOINTS ─────────────────────────────────────────────────

  // GET /trips/:id/expenses - List expenses for a trip (owner only)
  .get("/trips/:id/expenses", async ({ params: { id: tripId }, query, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const categoryFilter = query?.categoryId ? String(query.categoryId).trim() : null;

    try {
      // Resolve admin's member ID
      const adminMembers = await sql`
        SELECT id, name
        FROM trip_members
        WHERE trip_id = ${tripId} AND user_id = ${session.userId}
        LIMIT 1
      `;

      if (adminMembers.length === 0) {
        return {
          status: "success",
          count: 0,
          data: [],
        };
      }

      const adminMemberId = adminMembers[0].id;

      let expenses;
      if (categoryFilter && uuidRegex.test(categoryFilter)) {
        expenses = await sql`
          SELECT 
            e.id, 
            e.trip_id, 
            e.budget_category_id, 
            bc.name AS category_name,
            e.description, 
            e.amount::numeric::float8 AS amount, 
            e.expense_date,
            e.member_id,
            tm.name AS member_name
          FROM expenses e
          JOIN budget_categories bc ON bc.id = e.budget_category_id
          LEFT JOIN trip_members tm ON tm.id = e.member_id
          WHERE e.trip_id = ${tripId} AND e.member_id = ${adminMemberId} AND e.budget_category_id = ${categoryFilter}
          ORDER BY e.expense_date DESC, e.id DESC
        `;
      } else {
        expenses = await sql`
          SELECT 
            e.id, 
            e.trip_id, 
            e.budget_category_id, 
            bc.name AS category_name,
            e.description, 
            e.amount::numeric::float8 AS amount, 
            e.expense_date,
            e.member_id,
            tm.name AS member_name
          FROM expenses e
          JOIN budget_categories bc ON bc.id = e.budget_category_id
          LEFT JOIN trip_members tm ON tm.id = e.member_id
          WHERE e.trip_id = ${tripId} AND e.member_id = ${adminMemberId}
          ORDER BY e.expense_date DESC, e.id DESC
        `;
      }

      return {
        status: "success",
        count: expenses.length,
        data: expenses,
      };
    } catch (err: any) {
      console.error("[Get Expenses Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memuat daftar pengeluaran.",
      };
    }
  })

  // POST /trips/:id/expenses - Add an expense (owner only)
  .post("/trips/:id/expenses", async ({ params: { id: tripId }, headers, body, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const payload = (body as Record<string, any>) || {};
    const rawDesc = payload.description !== undefined ? payload.description : payload.notes;
    const description = rawDesc ? String(rawDesc).trim() : "";
    const categoryId = payload.budget_category_id ? String(payload.budget_category_id).trim() : "";
    const amountRaw = payload.amount;
    const dateRaw = payload.expense_date;

    if (!description) {
      set.status = 400;
      return {
        status: "error",
        message: "Deskripsi pengeluaran wajib diisi.",
      };
    }

    if (description.length > 255) {
      set.status = 400;
      return {
        status: "error",
        message: "Deskripsi maksimal 255 karakter.",
      };
    }

    if (!categoryId || !uuidRegex.test(categoryId)) {
      set.status = 400;
      return {
        status: "error",
        message: "Kategori anggaran wajib dipilih.",
      };
    }

    // Verify category belongs to this trip
    const categoryCheck = await sql`
      SELECT id, name
      FROM budget_categories
      WHERE id = ${categoryId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (categoryCheck.length === 0) {
      set.status = 400;
      return {
        status: "error",
        message: "Kategori anggaran tidak valid atau tidak termasuk dalam perjalanan ini.",
      };
    }

    if (amountRaw === undefined || amountRaw === null || String(amountRaw).trim() === "") {
      set.status = 400;
      return {
        status: "error",
        message: "Nominal pengeluaran wajib diisi.",
      };
    }

    const amount = Number(amountRaw);
    if (isNaN(amount) || amount <= 0) {
      set.status = 400;
      return {
        status: "error",
        message: "Nominal pengeluaran harus berupa angka lebih dari 0.",
      };
    }

    if (amount > 999999999999.99) {
      set.status = 400;
      return {
        status: "error",
        message: "Nominal pengeluaran melebihi batas maksimal.",
      };
    }

    if (!dateRaw) {
      set.status = 400;
      return {
        status: "error",
        message: "Tanggal transaksi pengeluaran wajib diisi.",
      };
    }

    const dateObj = new Date(dateRaw);
    if (isNaN(dateObj.getTime())) {
      set.status = 400;
      return {
        status: "error",
        message: "Format tanggal tidak valid.",
      };
    }

    const expenseDate = String(dateRaw).includes("T")
      ? dateObj.toISOString().split("T")[0]
      : String(dateRaw).split("T")[0];

    // Resolve Admin's member record for this trip
    const adminMembers = await sql`
      SELECT id, name
      FROM trip_members
      WHERE trip_id = ${tripId} AND user_id = ${session.userId}
      LIMIT 1
    `;

    if (adminMembers.length === 0) {
      set.status = 400;
      return {
        status: "error",
        message: "Data peserta admin tidak ditemukan pada perjalanan ini.",
      };
    }

    const memberId = adminMembers[0].id;
    const memberName = adminMembers[0].name;

    try {
      const [newExpense] = await sql`
        INSERT INTO expenses (trip_id, budget_category_id, member_id, description, amount, expense_date)
        VALUES (${tripId}, ${categoryId}, ${memberId}, ${description}, ${amount}, ${expenseDate})
        RETURNING id, trip_id, budget_category_id, member_id, description, amount::numeric::float8 AS amount, expense_date
      `;

      set.status = 201;
      return {
        status: "success",
        message: "Pengeluaran berhasil dicatat.",
        data: {
          ...newExpense,
          member_name: memberName,
          category_name: categoryCheck[0].name,
        },
      };
    } catch (err: any) {
      console.error("[Create Expense Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat mencatat pengeluaran.",
      };
    }
  })

  // GET /trips/:id/expenses/:expenseId - Detail expense (owner only)
  .get("/trips/:id/expenses/:expenseId", async ({ params: { id: tripId, expenseId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(expenseId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const adminMembers = await sql`
      SELECT id, name FROM trip_members WHERE trip_id = ${tripId} AND user_id = ${session.userId} LIMIT 1
    `;
    const adminMemberId = adminMembers.length > 0 ? adminMembers[0].id : null;

    if (!adminMemberId) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    const expenses = await sql`
      SELECT 
        e.id, 
        e.trip_id, 
        e.budget_category_id, 
        bc.name AS category_name,
        e.description, 
        e.amount::numeric::float8 AS amount, 
        e.expense_date,
        e.member_id,
        tm.name AS member_name
      FROM expenses e
      JOIN budget_categories bc ON bc.id = e.budget_category_id
      LEFT JOIN trip_members tm ON tm.id = e.member_id
      WHERE e.id = ${expenseId} AND e.trip_id = ${tripId} AND e.member_id = ${adminMemberId}
      LIMIT 1
    `;

    if (expenses.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    return {
      status: "success",
      data: expenses[0],
    };
  })

  // PATCH /trips/:id/expenses/:expenseId - Edit personal expense (owner only)
  .patch(
    "/trips/:id/expenses/:expenseId",
    async ({ params: { id: tripId, expenseId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      if (!uuidRegex.test(tripId) || !uuidRegex.test(expenseId)) {
        set.status = 404;
        return {
          status: "error",
          message: "Pengeluaran tidak ditemukan.",
        };
      }

      // Verify trip ownership
      const trips = await sql`
        SELECT id, user_id
        FROM trips
        WHERE id = ${tripId}
        LIMIT 1
      `;

      if (trips.length === 0 || trips[0].user_id !== session.userId) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
        };
      }

      const adminMembers = await sql`
        SELECT id, name FROM trip_members WHERE trip_id = ${tripId} AND user_id = ${session.userId} LIMIT 1
      `;
      const adminMemberId = adminMembers.length > 0 ? adminMembers[0].id : null;
      const adminMemberName = adminMembers.length > 0 ? adminMembers[0].name : session.name;

      const existingExp = await sql`
        SELECT id, trip_id, budget_category_id, description, amount, expense_date, member_id
        FROM expenses
        WHERE id = ${expenseId} AND trip_id = ${tripId}
        LIMIT 1
      `;

      if (existingExp.length === 0) {
        set.status = 404;
        return {
          status: "error",
          message: "Pengeluaran tidak ditemukan.",
        };
      }

      const current = existingExp[0];
      if (!adminMemberId || current.member_id !== adminMemberId) {
        set.status = 403;
        return {
          status: "error",
          message: "Anda tidak memiliki akses untuk mengubah pengeluaran ini.",
        };
      }

      const payload = (body as Record<string, any>) || {};

      let descVal = current.description;
      const rawDesc = payload.description !== undefined ? payload.description : payload.notes;
      if (rawDesc !== undefined) {
        descVal = String(rawDesc).trim();
        if (!descVal) {
          set.status = 400;
          return {
            status: "error",
            message: "Deskripsi pengeluaran tidak boleh kosong.",
          };
        }
        if (descVal.length > 255) {
          set.status = 400;
          return {
            status: "error",
            message: "Deskripsi maksimal 255 karakter.",
          };
        }
      }

      let catIdVal = current.budget_category_id;
      if (payload.budget_category_id !== undefined) {
        const checkCatId = String(payload.budget_category_id).trim();
        if (!checkCatId || !uuidRegex.test(checkCatId)) {
          set.status = 400;
          return {
            status: "error",
            message: "Kategori anggaran tidak valid.",
          };
        }

        const catCheck = await sql`
          SELECT id FROM budget_categories
          WHERE id = ${checkCatId} AND trip_id = ${tripId}
          LIMIT 1
        `;

        if (catCheck.length === 0) {
          set.status = 400;
          return {
            status: "error",
            message: "Kategori anggaran tidak termasuk dalam perjalanan ini.",
          };
        }
        catIdVal = checkCatId;
      }

      let amountVal = Number(current.amount);
      if (payload.amount !== undefined) {
        amountVal = Number(payload.amount);
        if (isNaN(amountVal) || amountVal <= 0) {
          set.status = 400;
          return {
            status: "error",
            message: "Nominal pengeluaran harus berupa angka lebih dari 0.",
          };
        }
        if (amountVal > 999999999999.99) {
          set.status = 400;
          return {
            status: "error",
            message: "Nominal pengeluaran melebihi batas maksimal.",
          };
        }
      }

      let dateVal =
        current.expense_date instanceof Date
          ? current.expense_date.toISOString().split("T")[0]
          : String(current.expense_date).split("T")[0];

      if (payload.expense_date !== undefined) {
        const dateObj = new Date(payload.expense_date);
        if (isNaN(dateObj.getTime())) {
          set.status = 400;
          return {
            status: "error",
            message: "Format tanggal tidak valid.",
          };
        }
        dateVal = String(payload.expense_date).includes("T")
          ? dateObj.toISOString().split("T")[0]
          : String(payload.expense_date).split("T")[0];
      }

      try {
        const [updated] = await sql`
          UPDATE expenses
          SET
            description = ${descVal},
            budget_category_id = ${catIdVal},
            amount = ${amountVal},
            expense_date = ${dateVal},
            member_id = ${adminMemberId}
          WHERE id = ${expenseId} AND trip_id = ${tripId} AND member_id = ${adminMemberId}
          RETURNING id, trip_id, budget_category_id, member_id, description, amount::numeric::float8 AS amount, expense_date
        `;

        const [catInfo] = await sql`SELECT name FROM budget_categories WHERE id = ${catIdVal}`;

        return {
          status: "success",
          message: "Pengeluaran berhasil diperbarui.",
          data: {
            ...updated,
            member_name: adminMemberName,
            category_name: catInfo ? catInfo.name : "",
          },
        };
      } catch (err: any) {
        console.error("[Update Expense Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat memperbarui pengeluaran.",
        };
      }
    }
  )

  // DELETE /trips/:id/expenses/:expenseId - Delete personal expense (owner only)
  .delete("/trips/:id/expenses/:expenseId", async ({ params: { id: tripId, expenseId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(expenseId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const adminMembers = await sql`
      SELECT id FROM trip_members WHERE trip_id = ${tripId} AND user_id = ${session.userId} LIMIT 1
    `;
    const adminMemberId = adminMembers.length > 0 ? adminMembers[0].id : null;

    const existingExp = await sql`
      SELECT id, member_id
      FROM expenses
      WHERE id = ${expenseId} AND trip_id = ${tripId}
      LIMIT 1
    `;

    if (existingExp.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    if (!adminMemberId || existingExp[0].member_id !== adminMemberId) {
      set.status = 403;
      return {
        status: "error",
        message: "Anda tidak memiliki akses untuk menghapus pengeluaran ini.",
      };
    }

    try {
      await sql`
        DELETE FROM expenses
        WHERE id = ${expenseId} AND trip_id = ${tripId} AND member_id = ${adminMemberId}
      `;

      return {
        status: "success",
        message: "Pengeluaran berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Expense Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus pengeluaran.",
      };
    }
  })

  // ── BUDGET SUMMARY ENDPOINT ────────────────────────────────────────────

  // GET /trips/:id/budget-summary - Compute live summary from database (owner only)
  .get("/trips/:id/budget-summary", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id, budget_notes
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    try {
      const [memberCountObj] = await sql`
        SELECT COUNT(*)::int AS count
        FROM trip_members
        WHERE trip_id = ${tripId} AND status = 'active'
      `;
      const memberCount = memberCountObj?.count || 1;

      // Get categories for this trip
      const categories = await sql`
        SELECT
          bc.id,
          bc.trip_id,
          bc.master_budget_category_id,
          mbc.name,
          mbc.name AS category_name,
          mbc.is_active AS master_category_is_active,
          bc.notes,
          bc.allocated_amount::numeric::float8 AS allocated_amount
        FROM budget_categories bc
        JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
        WHERE bc.trip_id = ${tripId}
        ORDER BY mbc.sort_order ASC, bc.id ASC
      `;

      const referenceBudgetPerMember = categories.reduce(
        (sum, c) => sum + Number(c.allocated_amount),
        0
      );

      const summaryPayload = {
        total_categories: categories.length,
        active_member_count: memberCount,
        member_count: memberCount,
        reference_budget_per_member: referenceBudgetPerMember,
        budget_notes: trips[0].budget_notes || null,
        budget_status: referenceBudgetPerMember > 0 ? "active" : "draft",
      };

      return {
        status: "success",
        data: {
          ...summaryPayload,
          summary: summaryPayload,
          categories,
        },
      };
    } catch (err: any) {
      console.error("[Get Budget Summary Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghitung ringkasan anggaran.",
      };
    }
  })

  // ── CHECKLIST MANAGEMENT ENDPOINTS ──────────────────────────────────────

  // GET /trips/:id/checklists - List master checklist items for trip (owner only)
  .get("/trips/:id/checklists", async ({ params: { id: tripId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    try {
      const items = await sql`
        SELECT id, trip_id, item, member_id
        FROM checklists
        WHERE trip_id = ${tripId} AND member_id IS NULL
        ORDER BY item ASC, id ASC
      `;

      return {
        status: "success",
        count: items.length,
        data: items,
      };
    } catch (err: any) {
      console.error("[Get Checklists Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memuat daftar checklist.",
      };
    }
  })

  // POST /trips/:id/checklists - Add master checklist item (owner only)
  .post("/trips/:id/checklists", async ({ params: { id: tripId }, headers, body, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const payload = (body as Record<string, any>) || {};
    const itemName = payload.item !== undefined ? String(payload.item).trim() : "";

    if (!itemName) {
      set.status = 400;
      return {
        status: "error",
        message: "Nama item checklist wajib diisi.",
      };
    }

    if (itemName.length > 255) {
      set.status = 400;
      return {
        status: "error",
        message: "Nama item checklist maksimal 255 karakter.",
      };
    }

    try {
      const [newChecklist] = await sql`
        INSERT INTO checklists (trip_id, item, is_completed, member_id)
        VALUES (${tripId}, ${itemName}, false, NULL)
        RETURNING id, trip_id, item, member_id
      `;

      set.status = 201;
      return {
        status: "success",
        message: "Item checklist berhasil ditambahkan.",
        data: newChecklist,
      };
    } catch (err: any) {
      console.error("[Create Checklist Item Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menambahkan item checklist.",
      };
    }
  })

  // GET /trips/:id/checklists/:checklistId - Detail of master checklist item (owner only)
  .get("/trips/:id/checklists/:checklistId", async ({ params: { id: tripId, checklistId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(checklistId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Item checklist tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const items = await sql`
      SELECT id, trip_id, item, member_id
      FROM checklists
      WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
      LIMIT 1
    `;

    if (items.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Item checklist tidak ditemukan.",
      };
    }

    return {
      status: "success",
      data: items[0],
    };
  })

  // PATCH /trips/:id/checklists/:checklistId - Update master item name (owner only)
  .patch(
    "/trips/:id/checklists/:checklistId",
    async ({ params: { id: tripId, checklistId }, headers, body, set }) => {
      const token = extractToken(headers as Record<string, string | undefined>);
      const session = getSession(token);

      if (!session) {
        set.status = 401;
        return {
          status: "error",
          message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
        };
      }

      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      if (!uuidRegex.test(tripId) || !uuidRegex.test(checklistId)) {
        set.status = 404;
        return {
          status: "error",
          message: "Item checklist tidak ditemukan.",
        };
      }

      // Verify trip ownership
      const trips = await sql`
        SELECT id, user_id
        FROM trips
        WHERE id = ${tripId}
        LIMIT 1
      `;

      if (trips.length === 0 || trips[0].user_id !== session.userId) {
        set.status = 404;
        return {
          status: "error",
          message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
        };
      }

      const existingItems = await sql`
        SELECT id, item, member_id
        FROM checklists
        WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
        LIMIT 1
      `;

      if (existingItems.length === 0) {
        set.status = 404;
        return {
          status: "error",
          message: "Item checklist tidak ditemukan.",
        };
      }

      const current = existingItems[0];
      const payload = (body as Record<string, any>) || {};

      let newItem = current.item;
      if (payload.item !== undefined) {
        const itemStr = String(payload.item).trim();
        if (!itemStr) {
          set.status = 400;
          return {
            status: "error",
            message: "Nama item checklist tidak boleh kosong.",
          };
        }
        if (itemStr.length > 255) {
          set.status = 400;
          return {
            status: "error",
            message: "Nama item checklist maksimal 255 karakter.",
          };
        }
        newItem = itemStr;
      }

      try {
        const [updated] = await sql`
          UPDATE checklists
          SET item = ${newItem}
          WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
          RETURNING id, trip_id, item, member_id
        `;

        return {
          status: "success",
          message: "Item checklist berhasil diperbarui.",
          data: updated,
        };
      } catch (err: any) {
        console.error("[Update Checklist Item Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat memperbarui item checklist.",
        };
      }
    }
  )

  // DELETE /trips/:id/checklists/:checklistId - Delete master checklist item (owner only)
  .delete("/trips/:id/checklists/:checklistId", async ({ params: { id: tripId, checklistId }, headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(tripId) || !uuidRegex.test(checklistId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Item checklist tidak ditemukan.",
      };
    }

    // Verify trip ownership
    const trips = await sql`
      SELECT id, user_id
      FROM trips
      WHERE id = ${tripId}
      LIMIT 1
    `;

    if (trips.length === 0 || trips[0].user_id !== session.userId) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan atau Anda tidak memiliki akses.",
      };
    }

    const existingItems = await sql`
      SELECT id
      FROM checklists
      WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
      LIMIT 1
    `;

    if (existingItems.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Item checklist tidak ditemukan.",
      };
    }

    try {
      await sql`
        DELETE FROM checklists
        WHERE id = ${checklistId} AND trip_id = ${tripId} AND member_id IS NULL
      `;

      return {
        status: "success",
        message: "Item checklist berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Checklist Item Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus item checklist.",
      };
    }
  })

  // ── MEMBER PERSONAL ACCESS ENDPOINTS ──────────────────────────────────────

  // POST /member/auth - Validate individual member access code and issue session
  .post(
    "/member/auth",
    async ({ body, set }) => {
      const payload = (body as Record<string, any>) || {};
      const rawCode = payload.code ? String(payload.code).trim().toUpperCase() : "";

      if (!rawCode) {
        set.status = 400;
        return {
          status: "error",
          message: "Kode akses wajib diisi.",
        };
      }

      const members = await sql`
        SELECT 
          tm.id, tm.trip_id, tm.name, tm.member_code, tm.role, tm.status,
          t.id AS trip_internal_id, t.trip_code, t.trip_name, t.destination,
          t.trip_type, t.start_date, t.end_date, t.description
        FROM trip_members tm
        JOIN trips t ON t.id = tm.trip_id
        WHERE UPPER(TRIM(tm.member_code)) = ${rawCode}
        LIMIT 1
      `;

      if (members.length === 0 || members[0].status !== "active") {
        set.status = 401;
        return {
          status: "error",
          message: "Kode akses tidak valid atau tidak aktif.",
        };
      }

      const memberRow = members[0];
      const { token } = createMemberSession({
        id: memberRow.id,
        tripId: memberRow.trip_id,
        name: memberRow.name || "Member",
        memberCode: memberRow.member_code,
        role: memberRow.role || "member",
      });

      // Set cookie header for member session
      const cookieOptions = [
        `holidayku_member_session=${encodeURIComponent(token)}`,
        "Path=/",
        "HttpOnly",
        "SameSite=Lax",
        `Max-Age=${7 * 24 * 60 * 60}`,
        ...(isProduction ? ["Secure"] : []),
      ].join("; ");

      set.headers["Set-Cookie"] = cookieOptions;

      return {
        status: "success",
        message: "Akses member berhasil diverifikasi.",
        token,
        member: {
          id: memberRow.id,
          name: memberRow.name,
          role: memberRow.role,
          member_code: memberRow.member_code,
        },
        trip: {
          id: memberRow.trip_internal_id,
          trip_code: memberRow.trip_code,
          trip_name: memberRow.trip_name,
          destination: memberRow.destination,
          trip_type: memberRow.trip_type,
          start_date: memberRow.start_date,
          end_date: memberRow.end_date,
          description: memberRow.description,
        },
      };
    },
    {
      body: t.Object({
        code: t.String(),
      }),
    }
  )

  // GET /member/trip - Member trip details (including itinerary, transportation, and budget categories)
  .get("/member/trip", async ({ headers, query, set }) => {
    const tripIdParam = (headers["x-trip-id"] || headers["x-holidayku-trip-id"] || (query as any)?.trip_id || (query as any)?.tripId) as string | undefined;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    const [trip] = await sql`
      SELECT id, trip_code, trip_name, destination, trip_type, start_date, end_date, description, budget_notes
      FROM trips
      WHERE id = ${session.tripId}
      LIMIT 1
    `;

    if (!trip) {
      set.status = 404;
      return {
        status: "error",
        message: "Perjalanan tidak ditemukan.",
      };
    }

    const itineraries = await sql`
      SELECT id, trip_id, date, time, activity, location, description
      FROM itineraries
      WHERE trip_id = ${session.tripId}
      ORDER BY date ASC, time ASC NULLS LAST, id ASC
    `;

    const transportations = await sql`
      SELECT
        t.id,
        t.trip_id,
        t.master_transportation_type_id,
        mtt.name AS type,
        mtt.name AS master_type_name,
        mtt.icon AS master_type_icon,
        mtt.is_active AS master_type_is_active,
        t.provider,
        t.departure,
        t.destination,
        t.departure_time,
        t.arrival_time,
        t.description
      FROM transportations t
      JOIN master_transportation_types mtt ON mtt.id = t.master_transportation_type_id
      WHERE t.trip_id = ${session.tripId}
      ORDER BY t.departure_time ASC NULLS LAST, t.id ASC
    `;

    const budgetCategories = await sql`
      SELECT
        bc.id,
        bc.trip_id,
        bc.master_budget_category_id,
        mbc.name,
        mbc.name AS category_name,
        mbc.is_active AS master_category_is_active,
        bc.notes,
        bc.allocated_amount::numeric::float8 AS allocated_amount
      FROM budget_categories bc
      JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
      WHERE bc.trip_id = ${session.tripId}
      ORDER BY mbc.sort_order ASC, bc.id ASC
    `;

    const totalPersonalAllocated = budgetCategories.reduce((sum, c) => sum + Number(c.allocated_amount), 0);

    const personalBudgetSummary = {
      total_allocated: totalPersonalAllocated,
      reference_budget_per_member: totalPersonalAllocated,
      category_count: budgetCategories.length,
      budget_notes: trip.budget_notes || null,
      budget_status: totalPersonalAllocated > 0 ? "active" : "draft",
    };

    const tripDetails = {
      member: {
        id: session.memberId,
        name: session.name,
        role: session.role,
        member_code: session.memberCode,
      },
      trip,
      itineraries,
      transportations,
      budget_categories: budgetCategories,
      personal_budget_summary: personalBudgetSummary,
    };

    return {
      status: "success",
      ...tripDetails,
      data: tripDetails,
    };
  })

  // GET /member/budget-summary - Member personal budget summary and category breakdown
  .get("/member/budget-summary", async ({ headers, query, set }) => {
    const tripIdParam = (headers["x-trip-id"] || headers["x-holidayku-trip-id"] || (query as any)?.trip_id || (query as any)?.tripId) as string | undefined;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    try {
      const [tripRow] = await sql`
        SELECT budget_notes FROM trips WHERE id = ${session.tripId} LIMIT 1
      `;

      const budgetCategories = await sql`
        SELECT
          bc.id,
          bc.trip_id,
          bc.master_budget_category_id,
          mbc.name,
          mbc.name AS category_name,
          mbc.is_active AS master_category_is_active,
          bc.notes,
          bc.allocated_amount::numeric::float8 AS allocated_amount
        FROM budget_categories bc
        JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
        WHERE bc.trip_id = ${session.tripId}
        ORDER BY mbc.sort_order ASC, bc.id ASC
      `;

      const totalPersonalAllocated = budgetCategories.reduce((sum, c) => sum + Number(c.allocated_amount), 0);

      const personalSummaryObj = {
        total_allocated: totalPersonalAllocated,
        reference_budget_per_member: totalPersonalAllocated,
        category_count: budgetCategories.length,
        budget_notes: tripRow?.budget_notes || null,
        budget_status: totalPersonalAllocated > 0 ? "active" : "draft",
      };

      return {
        status: "success",
        data: {
          ...personalSummaryObj,
          personal_summary: personalSummaryObj,
          categories: budgetCategories,
        },
      };
    } catch (err: any) {
      console.error("[Get Member Budget Summary Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memuat ringkasan anggaran member.",
      };
    }
  })

  // GET /member/checklists - Get unified checklist (trip requirements & member personal items)
  .get("/member/checklists", async ({ headers, query, set }) => {
    const q = (query as Record<string, string | undefined>) || {};
    const tripIdParam = q.trip_id || q.tripId;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi peserta tidak valid atau telah berakhir. Silakan masukkan kode akses kembali.",
      };
    }

    try {
      // 1. Shared trip checklists with individual completion for this member
      const adminChecklists = await sql`
        SELECT 
          c.id, 
          c.trip_id, 
          c.item, 
          c.member_id,
          'trip' AS source,
          COALESCE(cc.is_completed, false) AS is_completed
        FROM checklists c
        LEFT JOIN checklist_completions cc 
          ON cc.checklist_id = c.id AND cc.member_id = ${session.memberId}
        WHERE c.trip_id = ${session.tripId} AND c.member_id IS NULL
        ORDER BY c.item ASC, c.id ASC
      `;

      // 2. Personal checklists owned by this member (max 5)
      const personalChecklists = await sql`
        SELECT 
          c.id, 
          c.trip_id, 
          c.item, 
          c.member_id,
          'personal' AS source,
          c.is_completed
        FROM checklists c
        WHERE c.trip_id = ${session.tripId} AND c.member_id = ${session.memberId}
        ORDER BY c.id ASC
      `;

      const combinedItems = [...adminChecklists, ...personalChecklists];
      const totalItems = combinedItems.length;
      const completedItems = combinedItems.filter((i) => i.is_completed).length;
      const pendingItems = totalItems - completedItems;
      const progressPercentage =
        totalItems > 0 ? Number(((completedItems / totalItems) * 100).toFixed(1)) : 0;
      const personalCount = personalChecklists.length;
      const maxPersonal = 5;
      const canAddPersonal = personalCount < 5;

      return {
        status: "success",
        items: combinedItems,
        summary: {
          total_items: totalItems,
          completed_items: completedItems,
          pending_items: pendingItems,
          progress_percentage: progressPercentage,
          personal_count: personalCount,
          max_personal: maxPersonal,
          can_add_personal: canAddPersonal,
          // Compatibility with older components:
          total_personal: personalCount,
          completed_personal: personalChecklists.filter((i) => i.is_completed).length,
          can_add: canAddPersonal,
        },
        admin_checklists: adminChecklists,
        personal_checklists: personalChecklists,
      };
    } catch (err: any) {
      console.error("[Get Member Checklists Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memuat checklist perjalanan.",
      };
    }
  })

  // POST /member/checklists - Add personal checklist item (strictly maximum 5 per member with row lock)
  .post("/member/checklists", async ({ headers, query, body, set }) => {
    const q = (query as Record<string, string | undefined>) || {};
    const tripIdParam =
      q.trip_id || q.tripId || (body as Record<string, any>)?.trip_id || (body as Record<string, any>)?.tripId;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi peserta tidak valid atau telah berakhir. Silakan masukkan kode akses kembali.",
      };
    }

    const payload = (body as Record<string, any>) || {};
    const itemName = payload.item !== undefined ? String(payload.item).trim() : "";
    const isCompleted = Boolean(payload.is_completed ?? false);

    if (!itemName) {
      set.status = 400;
      return {
        status: "error",
        message: "Nama item checklist wajib diisi.",
      };
    }

    if (itemName.length > 255) {
      set.status = 400;
      return {
        status: "error",
        message: "Nama item checklist maksimal 255 karakter.",
      };
    }

    try {
      const newItem = await sql.begin(async (tx) => {
        // Lock member row in trip_members to protect from concurrent limit bypass
        const [memberRow] = await tx`
          SELECT id, trip_id
          FROM trip_members
          WHERE id = ${session.memberId} AND trip_id = ${session.tripId}
          FOR UPDATE
        `;

        if (!memberRow) {
          throw new Error("MEMBER_NOT_FOUND");
        }

        // Count only personal items for this member
        const [countRow] = await tx`
          SELECT COUNT(*)::int AS count
          FROM checklists
          WHERE trip_id = ${session.tripId} AND member_id = ${session.memberId}
        `;

        if (countRow.count >= 5) {
          throw new Error("LIMIT_EXCEEDED");
        }

        const [created] = await tx`
          INSERT INTO checklists (trip_id, member_id, item, is_completed)
          VALUES (${session.tripId}, ${session.memberId}, ${itemName}, ${isCompleted})
          RETURNING id, trip_id, member_id, item, is_completed
        `;
        return created;
      });

      set.status = 201;
      return {
        status: "success",
        message: "Item checklist pribadi berhasil ditambahkan.",
        data: {
          ...newItem,
          source: "personal",
        },
      };
    } catch (err: any) {
      if (err?.message === "LIMIT_EXCEEDED") {
        set.status = 400;
        return {
          status: "error",
          message: "Batas maksimal 5 checklist pribadi telah tercapai.",
        };
      }
      if (err?.message === "MEMBER_NOT_FOUND") {
        set.status = 404;
        return {
          status: "error",
          message: "Peserta tidak ditemukan pada perjalanan ini.",
        };
      }
      console.error("[Create Member Checklist Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menambahkan checklist pribadi.",
      };
    }
  })

  // PATCH /member/checklists/:checklistId - Toggle status or update checklist item
  .patch("/member/checklists/:checklistId", async ({ params: { checklistId }, headers, query, body, set }) => {
    const q = (query as Record<string, string | undefined>) || {};
    const tripIdParam =
      q.trip_id || q.tripId || (body as Record<string, any>)?.trip_id || (body as Record<string, any>)?.tripId;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi peserta tidak valid atau telah berakhir. Silakan masukkan kode akses kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(checklistId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Item checklist tidak ditemukan.",
      };
    }

    const items = await sql`
      SELECT id, trip_id, member_id, item, is_completed
      FROM checklists
      WHERE id = ${checklistId} AND trip_id = ${session.tripId}
      LIMIT 1
    `;

    if (items.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Item checklist tidak ditemukan.",
      };
    }

    const current = items[0];
    const payload = (body as Record<string, any>) || {};

    // ── CASE 1: Kebutuhan Trip (member_id IS NULL) ──
    if (current.member_id === null) {
      // Participant cannot rename master trip checklist items
      if (payload.item !== undefined && String(payload.item).trim() !== current.item) {
        set.status = 403;
        return {
          status: "error",
          message: "Nama checklist kebutuhan trip hanya dapat diubah oleh Admin.",
        };
      }

      const newIsCompleted =
        payload.is_completed !== undefined ? Boolean(payload.is_completed) : true;

      try {
        const [completion] = await sql`
          INSERT INTO checklist_completions (checklist_id, member_id, is_completed, updated_at)
          VALUES (${checklistId}, ${session.memberId}, ${newIsCompleted}, NOW())
          ON CONFLICT (checklist_id, member_id)
          DO UPDATE SET
            is_completed = EXCLUDED.is_completed,
            updated_at = NOW()
          RETURNING id, checklist_id, member_id, is_completed
        `;

        return {
          status: "success",
          message: "Status checklist berhasil diperbarui.",
          data: {
            id: current.id,
            trip_id: current.trip_id,
            member_id: null,
            item: current.item,
            is_completed: completion.is_completed,
            source: "trip",
          },
        };
      } catch (err: any) {
        console.error("[Update Trip Checklist Completion Error]", err);
        set.status = 500;
        return {
          status: "error",
          message: "Terjadi kesalahan server saat memperbarui status checklist.",
        };
      }
    }

    // ── CASE 2: Personal Checklist (member_id !== null) ──
    if (current.member_id !== session.memberId) {
      set.status = 403;
      return {
        status: "error",
        message: "Anda tidak memiliki akses untuk mengubah checklist ini.",
      };
    }

    let newItem = current.item;
    if (payload.item !== undefined) {
      const itemStr = String(payload.item).trim();
      if (!itemStr) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama item checklist tidak boleh kosong.",
        };
      }
      if (itemStr.length > 255) {
        set.status = 400;
        return {
          status: "error",
          message: "Nama item checklist maksimal 255 karakter.",
        };
      }
      newItem = itemStr;
    }

    const newIsCompleted =
      payload.is_completed !== undefined ? Boolean(payload.is_completed) : current.is_completed;

    try {
      const [updated] = await sql`
        UPDATE checklists
        SET item = ${newItem}, is_completed = ${newIsCompleted}
        WHERE id = ${checklistId} AND trip_id = ${session.tripId} AND member_id = ${session.memberId}
        RETURNING id, trip_id, member_id, item, is_completed
      `;

      return {
        status: "success",
        message: "Item checklist berhasil diperbarui.",
        data: {
          ...updated,
          source: "personal",
        },
      };
    } catch (err: any) {
      console.error("[Update Member Checklist Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memperbarui checklist pribadi.",
      };
    }
  })

  // DELETE /member/checklists/:checklistId - Delete personal checklist item
  .delete("/member/checklists/:checklistId", async ({ params: { checklistId }, headers, query, set }) => {
    const q = (query as Record<string, string | undefined>) || {};
    const tripIdParam = q.trip_id || q.tripId;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi peserta tidak valid atau telah berakhir. Silakan masukkan kode akses kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(checklistId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Item checklist tidak ditemukan.",
      };
    }

    const items = await sql`
      SELECT id, trip_id, member_id
      FROM checklists
      WHERE id = ${checklistId} AND trip_id = ${session.tripId}
      LIMIT 1
    `;

    if (items.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Item checklist tidak ditemukan.",
      };
    }

    const current = items[0];

    // Cannot delete shared trip checklist items
    if (current.member_id === null) {
      set.status = 403;
      return {
        status: "error",
        message: "Checklist kebutuhan trip tidak dapat dihapus oleh peserta.",
      };
    }

    // Cannot delete other member's personal checklist
    if (current.member_id !== session.memberId) {
      set.status = 403;
      return {
        status: "error",
        message: "Anda tidak memiliki akses untuk menghapus checklist ini.",
      };
    }

    try {
      await sql`
        DELETE FROM checklists
        WHERE id = ${checklistId} AND trip_id = ${session.tripId} AND member_id = ${session.memberId}
      `;

      return {
        status: "success",
        message: "Item checklist berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Member Checklist Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus checklist pribadi.",
      };
    }
  })

  // GET /member/expenses - Member only sees their own personal expenses
  .get("/member/expenses", async ({ headers, query, set }) => {
    const tripIdParam = (headers["x-trip-id"] || headers["x-holidayku-trip-id"] || (query as any)?.trip_id || (query as any)?.tripId) as string | undefined;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    try {
      const expenses = await sql`
        SELECT 
          e.id, 
          e.trip_id, 
          e.budget_category_id, 
          bc.name AS category_name,
          e.description, 
          e.amount::numeric::float8 AS amount, 
          e.expense_date,
          e.member_id
        FROM expenses e
        JOIN budget_categories bc ON bc.id = e.budget_category_id
        WHERE e.trip_id = ${session.tripId} AND e.member_id = ${session.memberId}
        ORDER BY e.expense_date DESC, e.id DESC
      `;

      const totalSpent = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

      return {
        status: "success",
        count: expenses.length,
        summary: {
          total_spent: totalSpent,
          count: expenses.length,
        },
        data: expenses,
      };
    } catch (err: any) {
      console.error("[Get Member Expenses Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memuat pengeluaran pribadi.",
      };
    }
  })

  // POST /member/expenses - Record a personal expense
  .post("/member/expenses", async ({ headers, query, body, set }) => {
    const payload = (body as Record<string, any>) || {};
    const tripIdParam = (headers["x-trip-id"] || headers["x-holidayku-trip-id"] || (query as any)?.trip_id || (query as any)?.tripId || payload.trip_id || payload.tripId) as string | undefined;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    const rawDesc = payload.description !== undefined ? payload.description : payload.notes;
    const description = rawDesc ? String(rawDesc).trim() : "";
    const categoryId = payload.budget_category_id ? String(payload.budget_category_id).trim() : "";
    const amountRaw = payload.amount;
    const dateRaw = payload.expense_date;

    if (!description) {
      set.status = 400;
      return {
        status: "error",
        message: "Deskripsi pengeluaran wajib diisi.",
      };
    }

    if (description.length > 255) {
      set.status = 400;
      return {
        status: "error",
        message: "Deskripsi maksimal 255 karakter.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!categoryId || !uuidRegex.test(categoryId)) {
      set.status = 400;
      return {
        status: "error",
        message: "Kategori anggaran wajib dipilih.",
      };
    }

    // Verify category belongs to this trip
    const categoryCheck = await sql`
      SELECT id, name
      FROM budget_categories
      WHERE id = ${categoryId} AND trip_id = ${session.tripId}
      LIMIT 1
    `;

    if (categoryCheck.length === 0) {
      set.status = 400;
      return {
        status: "error",
        message: "Kategori anggaran tidak valid atau tidak termasuk dalam perjalanan ini.",
      };
    }

    if (amountRaw === undefined || amountRaw === null || String(amountRaw).trim() === "") {
      set.status = 400;
      return {
        status: "error",
        message: "Nominal pengeluaran wajib diisi.",
      };
    }

    const amount = Number(amountRaw);
    if (isNaN(amount) || amount <= 0) {
      set.status = 400;
      return {
        status: "error",
        message: "Nominal pengeluaran harus berupa angka lebih dari 0.",
      };
    }

    if (amount > 999999999999.99) {
      set.status = 400;
      return {
        status: "error",
        message: "Nominal pengeluaran melebihi batas maksimal.",
      };
    }

    if (!dateRaw) {
      set.status = 400;
      return {
        status: "error",
        message: "Tanggal transaksi pengeluaran wajib diisi.",
      };
    }

    const dateObj = new Date(dateRaw);
    if (isNaN(dateObj.getTime())) {
      set.status = 400;
      return {
        status: "error",
        message: "Format tanggal tidak valid.",
      };
    }

    const expenseDate = String(dateRaw).includes("T")
      ? dateObj.toISOString().split("T")[0]
      : String(dateRaw).split("T")[0];

    try {
      const [newExpense] = await sql`
        INSERT INTO expenses (trip_id, member_id, budget_category_id, description, amount, expense_date)
        VALUES (${session.tripId}, ${session.memberId}, ${categoryId}, ${description}, ${amount}, ${expenseDate})
        RETURNING id, trip_id, member_id, budget_category_id, description, amount::numeric::float8 AS amount, expense_date
      `;

      set.status = 201;
      return {
        status: "success",
        message: "Pengeluaran pribadi berhasil dicatat.",
        data: {
          ...newExpense,
          category_name: categoryCheck[0].name,
        },
      };
    } catch (err: any) {
      console.error("[Create Member Expense Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat mencatat pengeluaran pribadi.",
      };
    }
  })

  // PATCH /member/expenses/:expenseId - Update own personal expense
  .patch("/member/expenses/:expenseId", async ({ params: { expenseId }, headers, query, body, set }) => {
    const payload = (body as Record<string, any>) || {};
    const tripIdParam = (headers["x-trip-id"] || headers["x-holidayku-trip-id"] || (query as any)?.trip_id || (query as any)?.tripId || payload.trip_id || payload.tripId) as string | undefined;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(expenseId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    const existingExp = await sql`
      SELECT id, trip_id, member_id, budget_category_id, description, amount, expense_date
      FROM expenses
      WHERE id = ${expenseId} AND trip_id = ${session.tripId}
      LIMIT 1
    `;

    if (existingExp.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    const current = existingExp[0];
    if (current.member_id !== session.memberId) {
      set.status = 403;
      return {
        status: "error",
        message: "Anda tidak memiliki akses untuk mengubah pengeluaran ini.",
      };
    }

    let descVal = current.description;
    const rawDesc = payload.description !== undefined ? payload.description : payload.notes;
    if (rawDesc !== undefined) {
      descVal = String(rawDesc).trim();
      if (!descVal) {
        set.status = 400;
        return {
          status: "error",
          message: "Deskripsi pengeluaran tidak boleh kosong.",
        };
      }
      if (descVal.length > 255) {
        set.status = 400;
        return {
          status: "error",
          message: "Deskripsi maksimal 255 karakter.",
        };
      }
    }

    let catIdVal = current.budget_category_id;
    if (payload.budget_category_id !== undefined) {
      const checkCatId = String(payload.budget_category_id).trim();
      if (!checkCatId || !uuidRegex.test(checkCatId)) {
        set.status = 400;
        return {
          status: "error",
          message: "Kategori anggaran tidak valid.",
        };
      }

      const catCheck = await sql`
        SELECT id FROM budget_categories
        WHERE id = ${checkCatId} AND trip_id = ${session.tripId}
        LIMIT 1
      `;

      if (catCheck.length === 0) {
        set.status = 400;
        return {
          status: "error",
          message: "Kategori anggaran tidak termasuk dalam perjalanan ini.",
        };
      }
      catIdVal = checkCatId;
    }

    let amountVal = Number(current.amount);
    if (payload.amount !== undefined) {
      amountVal = Number(payload.amount);
      if (isNaN(amountVal) || amountVal <= 0) {
        set.status = 400;
        return {
          status: "error",
          message: "Nominal pengeluaran harus berupa angka lebih dari 0.",
        };
      }
      if (amountVal > 999999999999.99) {
        set.status = 400;
        return {
          status: "error",
          message: "Nominal pengeluaran melebihi batas maksimal.",
        };
      }
    }

    let dateVal =
      current.expense_date instanceof Date
        ? current.expense_date.toISOString().split("T")[0]
        : String(current.expense_date).split("T")[0];

    if (payload.expense_date !== undefined) {
      const dateObj = new Date(payload.expense_date);
      if (isNaN(dateObj.getTime())) {
        set.status = 400;
        return {
          status: "error",
          message: "Format tanggal tidak valid.",
        };
      }
      dateVal = String(payload.expense_date).includes("T")
        ? dateObj.toISOString().split("T")[0]
        : String(payload.expense_date).split("T")[0];
    }

    try {
      const [updated] = await sql`
        UPDATE expenses
        SET
          description = ${descVal},
          budget_category_id = ${catIdVal},
          amount = ${amountVal},
          expense_date = ${dateVal}
        WHERE id = ${expenseId} AND trip_id = ${session.tripId} AND member_id = ${session.memberId}
        RETURNING id, trip_id, member_id, budget_category_id, description, amount::numeric::float8 AS amount, expense_date
      `;

      const [catInfo] = await sql`SELECT name FROM budget_categories WHERE id = ${catIdVal}`;

      return {
        status: "success",
        message: "Pengeluaran pribadi berhasil diperbarui.",
        data: {
          ...updated,
          category_name: catInfo ? catInfo.name : "",
        },
      };
    } catch (err: any) {
      console.error("[Update Member Expense Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat memperbarui pengeluaran.",
      };
    }
  })

  // DELETE /member/expenses/:expenseId - Delete personal expense
  .delete("/member/expenses/:expenseId", async ({ params: { expenseId }, headers, query, set }) => {
    const tripIdParam = (headers["x-trip-id"] || headers["x-holidayku-trip-id"] || (query as any)?.trip_id || (query as any)?.tripId) as string | undefined;
    const session = await resolveParticipantSession(headers as Record<string, string | undefined>, tripIdParam);

    if (!session) {
      set.status = 401;
      return {
        status: "error",
        message: "Sesi tidak valid atau telah berakhir. Silakan login atau masukkan kode akses kembali.",
      };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(expenseId)) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    const existingExp = await sql`
      SELECT id, member_id
      FROM expenses
      WHERE id = ${expenseId} AND trip_id = ${session.tripId}
      LIMIT 1
    `;

    if (existingExp.length === 0) {
      set.status = 404;
      return {
        status: "error",
        message: "Pengeluaran tidak ditemukan.",
      };
    }

    if (existingExp[0].member_id !== session.memberId) {
      set.status = 403;
      return {
        status: "error",
        message: "Anda tidak memiliki akses untuk menghapus pengeluaran ini.",
      };
    }

    try {
      await sql`
        DELETE FROM expenses
        WHERE id = ${expenseId} AND trip_id = ${session.tripId} AND member_id = ${session.memberId}
      `;

      return {
        status: "success",
        message: "Pengeluaran pribadi berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Member Expense Error]", err);
      set.status = 500;
      return {
        status: "error",
        message: "Terjadi kesalahan server saat menghapus pengeluaran.",
      };
    }
  })

  // POST /member/logout - Invalidate member session and clear cookie
  .post("/member/logout", ({ headers, set }) => {
    const token = extractMemberToken(headers as Record<string, string | undefined>);
    destroyMemberSession(token);

    const clearCookie = [
      "holidayku_member_session=",
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      "Max-Age=0",
      "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
      ...(isProduction ? ["Secure"] : []),
    ].join("; ");

    set.headers["Set-Cookie"] = clearCookie;

    return {
      status: "success",
      message: "Logout member berhasil.",
    };
  })

  // ── APPLICATION ADMIN ENDPOINTS (Role: app_admin Only) ─────────────────────

  // GET /admin/overview - Application KPI metrics & recent activity
  .get("/admin/overview", async ({ headers, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      // 1. Total registered accounts
      const [userCount] = await sql`SELECT COUNT(*)::int AS count FROM users`;

      // 2. Total trips
      const [tripCount] = await sql`SELECT COUNT(*)::int AS count FROM trips`;

      // 3. Total trip members
      const [memberCount] = await sql`SELECT COUNT(*)::int AS count FROM trip_members`;

      // 4. Trip status counts based on actual dates
      const [upcomingTrips] = await sql`SELECT COUNT(*)::int AS count FROM trips WHERE start_date > CURRENT_DATE`;
      const [ongoingTrips] = await sql`SELECT COUNT(*)::int AS count FROM trips WHERE CURRENT_DATE >= start_date AND CURRENT_DATE <= end_date`;
      const [completedTrips] = await sql`SELECT COUNT(*)::int AS count FROM trips WHERE end_date < CURRENT_DATE`;

      // 5. Recent registered accounts (last 5)
      const recentUsers = await sql`
        SELECT id, name, email, role, created_at
        FROM users
        ORDER BY created_at DESC
        LIMIT 5
      `;

      // 6. Recent trips (last 5)
      const recentTrips = await sql`
        SELECT
          t.id,
          t.trip_code,
          t.trip_name,
          t.destination,
          t.trip_type,
          t.start_date,
          t.end_date,
          t.created_at,
          u.name AS owner_name,
          u.email AS owner_email,
          (SELECT COUNT(*)::int FROM trip_members tm WHERE tm.trip_id = t.id) AS member_count
        FROM trips t
        LEFT JOIN users u ON u.id = t.user_id
        ORDER BY t.created_at DESC
        LIMIT 5
      `;

      // 7. Recent activity logs (last 5)
      const recentLogs = await sql`
        SELECT id, actor_email, action, entity_type, entity_id, outcome, created_at
        FROM activity_logs
        ORDER BY created_at DESC
        LIMIT 5
      `;

      return {
        status: "success",
        data: {
          metrics: {
            totalUsers: userCount?.count || 0,
            totalTrips: tripCount?.count || 0,
            totalMembers: memberCount?.count || 0,
            upcomingTrips: upcomingTrips?.count || 0,
            ongoingTrips: ongoingTrips?.count || 0,
            completedTrips: completedTrips?.count || 0,
          },
          recentUsers,
          recentTrips,
          recentLogs,
        },
      };
    } catch (err: any) {
      console.error("[Admin Overview Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat ringkasan data admin." };
    }
  })

  // GET /admin/users - Manajemen Pengguna (paginated, search, filter)
  .get("/admin/users", async ({ headers, query, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || "10"), 10) || 10));
      const offset = (page - 1) * limit;
      const search = (query.search || "").trim();
      const roleFilter = (query.role || "").trim();
      const statusFilter = (query.status || "").trim();

      let searchCondition = sql``;
      if (search) {
        searchCondition = sql`AND (u.name ILIKE ${'%' + search + '%'} OR u.email ILIKE ${'%' + search + '%'})`;
      }

      let roleCondition = sql``;
      if (roleFilter && (roleFilter === "user" || roleFilter === "app_admin")) {
        roleCondition = sql`AND u.role = ${roleFilter}`;
      }

      let statusCondition = sql``;
      if (statusFilter === "blocked") {
        statusCondition = sql`AND u.is_blocked = true`;
      } else if (statusFilter === "active") {
        statusCondition = sql`AND u.is_blocked = false`;
      }

      const [totalRow] = await sql`
        SELECT COUNT(*)::int AS count
        FROM users u
        WHERE 1=1 ${searchCondition} ${roleCondition} ${statusCondition}
      `;
      const total = totalRow?.count || 0;

      const users = await sql`
        SELECT
          u.id,
          u.name,
          u.email,
          u.role,
          u.avatar_url,
          u.is_blocked,
          u.blocked_at,
          u.blocked_by,
          (SELECT name FROM users b WHERE b.id = u.blocked_by) AS blocked_by_name,
          u.created_at,
          (SELECT COUNT(*)::int FROM trips t WHERE t.user_id = u.id) AS trips_count
        FROM users u
        WHERE 1=1 ${searchCondition} ${roleCondition} ${statusCondition}
        ORDER BY u.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;

      return {
        status: "success",
        data: users,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      };
    } catch (err: any) {
      console.error("[Admin Users Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat data pengguna." };
    }
  })

  // POST /admin/users/:id/block - Blokir akun pengguna (Super Admin only)
  .post("/admin/users/:id/block", async ({ headers, params, body, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      const targetId = params.id;
      if (!targetId) {
        set.status = 400;
        return { status: "error", message: "ID pengguna target wajib disertakan." };
      }

      // Security rule: Super Admin tidak dapat memblokir dirinya sendiri
      if (targetId === adminSession.userId) {
        set.status = 400;
        return { status: "error", message: "Super Admin tidak dapat memblokir akun miliknya sendiri." };
      }

      // Query target user
      const [targetUser] = await sql`
        SELECT id, name, email, role, is_blocked
        FROM users
        WHERE id = ${targetId}
        LIMIT 1
      `;

      if (!targetUser) {
        set.status = 404;
        return { status: "error", message: "Pengguna tidak ditemukan." };
      }

      // Security rule: Super Admin tidak dapat memblokir Super Admin lainnya
      if (targetUser.role === "app_admin") {
        set.status = 403;
        return { status: "error", message: "Super Admin tidak dapat memblokir akun Super Admin lainnya." };
      }

      // Check if already blocked
      if (targetUser.is_blocked) {
        set.status = 400;
        return { status: "error", message: "Akun pengguna ini sudah dalam status diblokir." };
      }

      // Update database: set is_blocked = true, record timestamp and actor
      await sql`
        UPDATE users
        SET is_blocked = true,
            blocked_at = NOW(),
            blocked_by = ${adminSession.userId},
            updated_at = NOW()
        WHERE id = ${targetId}
      `;

      // Invalidate all active sessions for this user & update in-memory cache
      blockedUserIds.add(targetId);
      revokeAllSessions(targetId);

      // Log activity
      const reason = (body as any)?.reason || "Diblokir oleh Administrator";
      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "USER_BLOCKED",
        entityType: "user",
        entityId: targetId,
        details: {
          target_name: targetUser.name,
          target_email: targetUser.email,
          reason,
        },
        outcome: "success",
      });

      return {
        status: "success",
        message: `Pengguna "${targetUser.name}" (${targetUser.email}) berhasil diblokir.`,
        data: {
          id: targetId,
          is_blocked: true,
          blocked_at: new Date().toISOString(),
          blocked_by: adminSession.userId,
        },
      };
    } catch (err: any) {
      console.error("[Admin Block User Error]", err);
      set.status = 500;
      return { status: "error", message: "Terjadi kesalahan pada server saat memblokir pengguna." };
    }
  })

  // POST /admin/users/:id/unblock - Buka blokir akun pengguna (Super Admin only)
  .post("/admin/users/:id/unblock", async ({ headers, params, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      const targetId = params.id;
      if (!targetId) {
        set.status = 400;
        return { status: "error", message: "ID pengguna target wajib disertakan." };
      }

      // Query target user
      const [targetUser] = await sql`
        SELECT id, name, email, role, is_blocked
        FROM users
        WHERE id = ${targetId}
        LIMIT 1
      `;

      if (!targetUser) {
        set.status = 404;
        return { status: "error", message: "Pengguna tidak ditemukan." };
      }

      // Check if not blocked
      if (!targetUser.is_blocked) {
        set.status = 400;
        return { status: "error", message: "Akun pengguna ini tidak dalam status diblokir." };
      }

      // Update database: remove block status
      await sql`
        UPDATE users
        SET is_blocked = false,
            blocked_at = NULL,
            blocked_by = NULL,
            updated_at = NOW()
        WHERE id = ${targetId}
      `;

      // Remove from in-memory cache
      blockedUserIds.delete(targetId);

      // Log activity
      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "USER_UNBLOCKED",
        entityType: "user",
        entityId: targetId,
        details: {
          target_name: targetUser.name,
          target_email: targetUser.email,
          unblocked_at: new Date().toISOString(),
        },
        outcome: "success",
      });

      return {
        status: "success",
        message: `Blokir pengguna "${targetUser.name}" (${targetUser.email}) berhasil dibuka.`,
        data: {
          id: targetId,
          is_blocked: false,
        },
      };
    } catch (err: any) {
      console.error("[Admin Unblock User Error]", err);
      set.status = 500;
      return { status: "error", message: "Terjadi kesalahan pada server saat membuka blokir pengguna." };
    }
  })

  // ── Master Data: User-Facing / Trip Form Endpoints ─────────────────────────

  // GET /master/transportation-types - List active master transportation types (authenticated)
  .get("/master/transportation-types", async ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);
    if (!session) {
      set.status = 401;
      return { status: "error", message: "Sesi tidak valid atau telah berakhir. Silakan login kembali." };
    }

    try {
      const types = await sql`
        SELECT id, name, icon, sort_order, is_active
        FROM master_transportation_types
        WHERE is_active = true
        ORDER BY sort_order ASC, name ASC
      `;

      return {
        status: "success",
        data: types,
      };
    } catch (err: any) {
      console.error("[Get Active Master Transportation Types Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat daftar jenis transportasi master." };
    }
  })

  // GET /master/budget-categories - List active master budget categories (authenticated)
  .get("/master/budget-categories", async ({ headers, set }) => {
    const token = extractToken(headers as Record<string, string | undefined>);
    const session = getSession(token);
    if (!session) {
      set.status = 401;
      return { status: "error", message: "Sesi tidak valid atau telah berakhir. Silakan login kembali." };
    }

    try {
      const categories = await sql`
        SELECT id, name, description, sort_order, is_active
        FROM master_budget_categories
        WHERE is_active = true
        ORDER BY sort_order ASC, name ASC
      `;

      return {
        status: "success",
        data: categories,
      };
    } catch (err: any) {
      console.error("[Get Active Master Budget Categories Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat daftar kategori budget master." };
    }
  })

  // ── Data Master: Budget Categories ──────────────────────────────────────────

  // GET /admin/master/budget-categories - List master budget categories with usage count
  .get("/admin/master/budget-categories", async ({ headers, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      const categories = await sql`
        SELECT
          mbc.id,
          mbc.name,
          mbc.description,
          mbc.is_active,
          mbc.sort_order,
          mbc.created_at,
          mbc.updated_at,
          (SELECT COUNT(*)::int FROM budget_categories bc WHERE bc.master_budget_category_id = mbc.id) AS usage_count
        FROM master_budget_categories mbc
        ORDER BY mbc.sort_order ASC, mbc.created_at ASC
      `;

      return {
        status: "success",
        data: categories,
      };
    } catch (err: any) {
      console.error("[Admin Master Budget Categories Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat data master kategori budget." };
    }
  })

  // POST /admin/master/budget-categories - Create master budget category
  .post("/admin/master/budget-categories", async ({ headers, body, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const payload = (body as Record<string, any>) || {};
    const name = payload.name ? String(payload.name).trim() : "";
    const description = payload.description ? String(payload.description).trim() : null;
    const sortOrder = parseInt(String(payload.sort_order || "0"), 10) || 0;

    if (!name || name.length < 2 || name.length > 100) {
      set.status = 400;
      return { status: "error", message: "Nama kategori budget harus antara 2 hingga 100 karakter." };
    }

    try {
      const [existing] = await sql`
        SELECT id FROM master_budget_categories WHERE LOWER(name) = ${name.toLowerCase()} LIMIT 1
      `;
      if (existing) {
        set.status = 409;
        return { status: "error", message: "Kategori budget dengan nama tersebut sudah ada." };
      }

      const [newCategory] = await sql`
        INSERT INTO master_budget_categories (name, description, sort_order, is_active, created_at, updated_at)
        VALUES (${name}, ${description}, ${sortOrder}, true, NOW(), NOW())
        RETURNING id, name, description, sort_order, is_active, created_at
      `;

      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "create_master_budget_category",
        entityType: "master_budget_category",
        entityId: String(newCategory.id),
        details: { name: newCategory.name, description: newCategory.description },
      });

      set.status = 201;
      return {
        status: "success",
        message: "Kategori budget master berhasil ditambahkan.",
        data: newCategory,
      };
    } catch (err: any) {
      console.error("[Create Master Budget Category Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal menambahkan kategori budget master." };
    }
  })

  // PUT /admin/master/budget-categories/:id - Update master budget category
  .put("/admin/master/budget-categories/:id", async ({ headers, params: { id }, body, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const idInt = parseInt(String(id), 10);
    if (isNaN(idInt) || idInt <= 0) {
      set.status = 400;
      return { status: "error", message: "ID kategori budget master tidak valid." };
    }

    const payload = (body as Record<string, any>) || {};
    const name = payload.name !== undefined ? String(payload.name).trim() : undefined;
    const description = payload.description !== undefined ? (payload.description ? String(payload.description).trim() : null) : undefined;
    const isActive = payload.is_active !== undefined ? Boolean(payload.is_active) : undefined;
    const sortOrder = payload.sort_order !== undefined ? parseInt(String(payload.sort_order), 10) : undefined;

    try {
      const [existing] = await sql`
        SELECT id, name, description, is_active, sort_order
        FROM master_budget_categories
        WHERE id = ${idInt}
        LIMIT 1
      `;
      if (!existing) {
        set.status = 404;
        return { status: "error", message: "Kategori budget master tidak ditemukan." };
      }

      if (name !== undefined) {
        if (!name || name.length < 2 || name.length > 100) {
          set.status = 400;
          return { status: "error", message: "Nama kategori budget harus antara 2 hingga 100 karakter." };
        }

        // Check duplicate name on another category
        const [duplicate] = await sql`
          SELECT id FROM master_budget_categories
          WHERE LOWER(name) = ${name.toLowerCase()} AND id != ${idInt}
          LIMIT 1
        `;
        if (duplicate) {
          set.status = 409;
          return { status: "error", message: "Kategori budget dengan nama tersebut sudah digunakan." };
        }
      }

      const updatedName = name !== undefined ? name : existing.name;
      const updatedDesc = description !== undefined ? description : existing.description;
      const updatedActive = isActive !== undefined ? isActive : existing.is_active;
      const updatedSort = sortOrder !== undefined ? sortOrder : existing.sort_order;

      const [updated] = await sql`
        UPDATE master_budget_categories
        SET name = ${updatedName},
            description = ${updatedDesc},
            is_active = ${updatedActive},
            sort_order = ${updatedSort},
            updated_at = NOW()
        WHERE id = ${idInt}
        RETURNING id, name, description, is_active, sort_order, updated_at
      `;

      // Synchronize legacy text column in trip records so both remain consistent
      if (name !== undefined) {
        await sql`
          UPDATE budget_categories
          SET name = ${updatedName}
          WHERE master_budget_category_id = ${idInt}
        `;
      }

      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "update_master_budget_category",
        entityType: "master_budget_category",
        entityId: String(idInt),
        details: { old: existing, new: updated },
      });

      return {
        status: "success",
        message: "Kategori budget master berhasil diperbarui.",
        data: updated,
      };
    } catch (err: any) {
      console.error("[Update Master Budget Category Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memperbarui kategori budget master." };
    }
  })

  // DELETE /admin/master/budget-categories/:id - Safe deactivation / delete of master budget category
  .delete("/admin/master/budget-categories/:id", async ({ headers, params: { id }, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const idInt = parseInt(String(id), 10);
    if (isNaN(idInt) || idInt <= 0) {
      set.status = 400;
      return { status: "error", message: "ID kategori budget master tidak valid." };
    }

    try {
      const [category] = await sql`
        SELECT id, name FROM master_budget_categories WHERE id = ${idInt} LIMIT 1
      `;
      if (!category) {
        set.status = 404;
        return { status: "error", message: "Kategori budget master tidak ditemukan." };
      }

      // Check if any existing trips use this master category
      const [usage] = await sql`
        SELECT COUNT(*)::int AS count FROM budget_categories WHERE master_budget_category_id = ${idInt}
      `;
      const usageCount = usage?.count || 0;

      if (usageCount > 0) {
        // Safe deactivation: do NOT delete, mark inactive
        await sql`
          UPDATE master_budget_categories
          SET is_active = false, updated_at = NOW()
          WHERE id = ${idInt}
        `;

        await logActivity({
          actorId: adminSession.userId,
          actorEmail: adminSession.email,
          action: "deactivate_master_budget_category",
          entityType: "master_budget_category",
          entityId: String(idInt),
          details: { name: category.name, reason: `Used by ${usageCount} trip budget categories` },
        });

        return {
          status: "success",
          action: "deactivated",
          message: `Kategori sedang digunakan oleh ${usageCount} perjalanan. Status dinonaktifkan agar tidak muncul pada template perjalanan baru tanpa menghapus data perjalanan yang sudah ada.`,
        };
      }

      // Safe to delete if not used in any trips
      await sql`DELETE FROM master_budget_categories WHERE id = ${idInt}`;

      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "delete_master_budget_category",
        entityType: "master_budget_category",
        entityId: String(idInt),
        details: { name: category.name },
      });

      return {
        status: "success",
        action: "deleted",
        message: "Kategori budget master berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Master Budget Category Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memproses penghapusan kategori budget master." };
    }
  })

  // ── Data Master: Transportation Types ───────────────────────────────────────

  // GET /admin/master/transportation-types - List master transportation types with usage count
  .get("/admin/master/transportation-types", async ({ headers, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      const types = await sql`
        SELECT
          mtt.id,
          mtt.name,
          mtt.icon,
          mtt.is_active,
          mtt.sort_order,
          mtt.created_at,
          mtt.updated_at,
          (SELECT COUNT(*)::int FROM transportations t WHERE t.master_transportation_type_id = mtt.id) AS usage_count
        FROM master_transportation_types mtt
        ORDER BY mtt.sort_order ASC, mtt.created_at ASC
      `;

      return {
        status: "success",
        data: types,
      };
    } catch (err: any) {
      console.error("[Admin Master Transportation Types Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat data master jenis transportasi." };
    }
  })

  // POST /admin/master/transportation-types - Create master transportation type
  .post("/admin/master/transportation-types", async ({ headers, body, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const payload = (body as Record<string, any>) || {};
    const name = payload.name ? String(payload.name).trim() : "";
    const icon = payload.icon ? String(payload.icon).trim() : "Plane";
    const sortOrder = parseInt(String(payload.sort_order || "0"), 10) || 0;

    if (!name || name.length < 2 || name.length > 50) {
      set.status = 400;
      return { status: "error", message: "Nama jenis transportasi harus antara 2 hingga 50 karakter." };
    }

    try {
      const [existing] = await sql`
        SELECT id FROM master_transportation_types WHERE LOWER(name) = ${name.toLowerCase()} LIMIT 1
      `;
      if (existing) {
        set.status = 409;
        return { status: "error", message: "Jenis transportasi dengan nama tersebut sudah ada." };
      }

      const [newType] = await sql`
        INSERT INTO master_transportation_types (name, icon, sort_order, is_active, created_at, updated_at)
        VALUES (${name}, ${icon}, ${sortOrder}, true, NOW(), NOW())
        RETURNING id, name, icon, sort_order, is_active, created_at
      `;

      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "create_master_transportation_type",
        entityType: "master_transportation_type",
        entityId: String(newType.id),
        details: { name: newType.name, icon: newType.icon },
      });

      set.status = 201;
      return {
        status: "success",
        message: "Jenis transportasi master berhasil ditambahkan.",
        data: newType,
      };
    } catch (err: any) {
      console.error("[Create Master Transportation Type Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal menambahkan jenis transportasi master." };
    }
  })

  // PUT /admin/master/transportation-types/:id - Update master transportation type
  .put("/admin/master/transportation-types/:id", async ({ headers, params: { id }, body, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const idInt = parseInt(String(id), 10);
    if (isNaN(idInt) || idInt <= 0) {
      set.status = 400;
      return { status: "error", message: "ID jenis transportasi master tidak valid." };
    }

    const payload = (body as Record<string, any>) || {};
    const name = payload.name !== undefined ? String(payload.name).trim() : undefined;
    const icon = payload.icon !== undefined ? String(payload.icon).trim() : undefined;
    const isActive = payload.is_active !== undefined ? Boolean(payload.is_active) : undefined;
    const sortOrder = payload.sort_order !== undefined ? parseInt(String(payload.sort_order), 10) : undefined;

    try {
      const [existing] = await sql`
        SELECT id, name, icon, is_active, sort_order
        FROM master_transportation_types
        WHERE id = ${idInt}
        LIMIT 1
      `;
      if (!existing) {
        set.status = 404;
        return { status: "error", message: "Jenis transportasi master tidak ditemukan." };
      }

      if (name !== undefined) {
        if (!name || name.length < 2 || name.length > 50) {
          set.status = 400;
          return { status: "error", message: "Nama jenis transportasi harus antara 2 hingga 50 karakter." };
        }

        const [duplicate] = await sql`
          SELECT id FROM master_transportation_types
          WHERE LOWER(name) = ${name.toLowerCase()} AND id != ${idInt}
          LIMIT 1
        `;
        if (duplicate) {
          set.status = 409;
          return { status: "error", message: "Jenis transportasi dengan nama tersebut sudah digunakan." };
        }
      }

      const updatedName = name !== undefined ? name : existing.name;
      const updatedIcon = icon !== undefined ? icon : existing.icon;
      const updatedActive = isActive !== undefined ? isActive : existing.is_active;
      const updatedSort = sortOrder !== undefined ? sortOrder : existing.sort_order;

      const [updated] = await sql`
        UPDATE master_transportation_types
        SET name = ${updatedName},
            icon = ${updatedIcon},
            is_active = ${updatedActive},
            sort_order = ${updatedSort},
            updated_at = NOW()
        WHERE id = ${idInt}
        RETURNING id, name, icon, is_active, sort_order, updated_at
      `;

      // Synchronize legacy text column in trip records so both remain consistent
      if (name !== undefined) {
        await sql`
          UPDATE transportations
          SET type = ${updatedName}
          WHERE master_transportation_type_id = ${idInt}
        `;
      }

      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "update_master_transportation_type",
        entityType: "master_transportation_type",
        entityId: String(idInt),
        details: { old: existing, new: updated },
      });

      return {
        status: "success",
        message: "Jenis transportasi master berhasil diperbarui.",
        data: updated,
      };
    } catch (err: any) {
      console.error("[Update Master Transportation Type Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memperbarui jenis transportasi master." };
    }
  })

  // DELETE /admin/master/transportation-types/:id - Safe deactivation / delete of transportation type
  .delete("/admin/master/transportation-types/:id", async ({ headers, params: { id }, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const idInt = parseInt(String(id), 10);
    if (isNaN(idInt) || idInt <= 0) {
      set.status = 400;
      return { status: "error", message: "ID jenis transportasi master tidak valid." };
    }

    try {
      const [transportType] = await sql`
        SELECT id, name FROM master_transportation_types WHERE id = ${idInt} LIMIT 1
      `;
      if (!transportType) {
        set.status = 404;
        return { status: "error", message: "Jenis transportasi master tidak ditemukan." };
      }

      const [usage] = await sql`
        SELECT COUNT(*)::int AS count FROM transportations WHERE master_transportation_type_id = ${idInt}
      `;
      const usageCount = usage?.count || 0;

      if (usageCount > 0) {
        await sql`
          UPDATE master_transportation_types
          SET is_active = false, updated_at = NOW()
          WHERE id = ${idInt}
        `;

        await logActivity({
          actorId: adminSession.userId,
          actorEmail: adminSession.email,
          action: "deactivate_master_transportation_type",
          entityType: "master_transportation_type",
          entityId: String(idInt),
          details: { name: transportType.name, reason: `Used by ${usageCount} trip transportations` },
        });

        return {
          status: "success",
          action: "deactivated",
          message: `Jenis transportasi sedang digunakan oleh ${usageCount} catatan perjalanan. Status dinonaktifkan tanpa menghapus riwayat perjalanan yang ada.`,
        };
      }

      await sql`DELETE FROM master_transportation_types WHERE id = ${idInt}`;

      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "delete_master_transportation_type",
        entityType: "master_transportation_type",
        entityId: String(idInt),
        details: { name: transportType.name },
      });

      return {
        status: "success",
        action: "deleted",
        message: "Jenis transportasi master berhasil dihapus.",
      };
    } catch (err: any) {
      console.error("[Delete Master Transportation Type Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memproses penghapusan jenis transportasi master." };
    }
  })

  // ── Data Master: App Settings ───────────────────────────────────────────────

  // GET /admin/settings - Get application settings
  .get("/admin/settings", async ({ headers, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      const settings = await sql`
        SELECT key, value, description, updated_at
        FROM app_settings
        ORDER BY key ASC
      `;

      return {
        status: "success",
        data: settings,
      };
    } catch (err: any) {
      console.error("[Admin Settings Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat pengaturan aplikasi." };
    }
  })

  // PUT /admin/settings - Update application settings
  .put("/admin/settings", async ({ headers, body, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const payload = (body as Record<string, any>) || {};
    const settings = payload.settings;

    if (!settings || typeof settings !== "object") {
      set.status = 400;
      return { status: "error", message: "Payload settings tidak valid." };
    }

    // Only allow editing safe, predefined application settings
    const ALLOWED_KEYS = ["app_name", "max_members_per_trip", "max_personal_checklists"];

    try {
      for (const [key, val] of Object.entries(settings)) {
        if (ALLOWED_KEYS.includes(key)) {
          await sql`
            UPDATE app_settings
            SET value = ${String(val)}, updated_at = NOW()
            WHERE key = ${key}
          `;
        }
      }

      await logActivity({
        actorId: adminSession.userId,
        actorEmail: adminSession.email,
        action: "update_app_settings",
        entityType: "app_settings",
        details: { updatedKeys: Object.keys(settings).filter((k) => ALLOWED_KEYS.includes(k)) },
      });

      const updatedSettings = await sql`
        SELECT key, value, description, updated_at
        FROM app_settings
        ORDER BY key ASC
      `;

      return {
        status: "success",
        message: "Pengaturan aplikasi berhasil disimpan.",
        data: updatedSettings,
      };
    } catch (err: any) {
      console.error("[Update Settings Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal menyimpan pengaturan aplikasi." };
    }
  })

  // ── Monitoring Trip (STRICTLY READ-ONLY) ───────────────────────────────────

  // GET /admin/trips - List all trips across all users for monitoring
  .get("/admin/trips", async ({ headers, query, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || "10"), 10) || 10));
      const offset = (page - 1) * limit;
      const search = (query.search || "").trim();
      const tripType = (query.trip_type || "").trim();
      const statusFilter = (query.status || "").trim();

      let searchCondition = sql``;
      if (search) {
        searchCondition = sql`AND (t.trip_name ILIKE ${'%' + search + '%'} OR t.destination ILIKE ${'%' + search + '%'} OR t.trip_code ILIKE ${'%' + search + '%'} OR u.name ILIKE ${'%' + search + '%'})`;
      }

      let typeCondition = sql``;
      if (tripType && (tripType === "solo" || tripType === "group")) {
        typeCondition = sql`AND t.trip_type = ${tripType}`;
      }

      let statusCondition = sql``;
      if (statusFilter === "upcoming") {
        statusCondition = sql`AND t.start_date > CURRENT_DATE`;
      } else if (statusFilter === "ongoing") {
        statusCondition = sql`AND CURRENT_DATE >= t.start_date AND CURRENT_DATE <= t.end_date`;
      } else if (statusFilter === "completed" || statusFilter === "past") {
        statusCondition = sql`AND t.end_date < CURRENT_DATE`;
      }

      const [totalRow] = await sql`
        SELECT COUNT(*)::int AS count
        FROM trips t
        LEFT JOIN users u ON u.id = t.user_id
        WHERE 1=1 ${searchCondition} ${typeCondition} ${statusCondition}
      `;
      const total = totalRow?.count || 0;

      const trips = await sql`
        SELECT
          t.id,
          t.trip_code,
          t.trip_name,
          t.destination,
          t.trip_type,
          t.start_date,
          t.end_date,
          t.created_at,
          t.updated_at,
          u.id AS owner_id,
          u.name AS owner_name,
          u.email AS owner_email,
          (SELECT COUNT(*)::int FROM trip_members tm WHERE tm.trip_id = t.id) AS member_count,
          CASE
            WHEN t.end_date < CURRENT_DATE THEN 'completed'
            WHEN CURRENT_DATE >= t.start_date AND CURRENT_DATE <= t.end_date THEN 'ongoing'
            ELSE 'upcoming'
          END AS status
        FROM trips t
        LEFT JOIN users u ON u.id = t.user_id
        WHERE 1=1 ${searchCondition} ${typeCondition} ${statusCondition}
        ORDER BY t.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;

      return {
        status: "success",
        data: trips,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      };
    } catch (err: any) {
      console.error("[Admin Trips Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat daftar perjalanan." };
    }
  })

  // GET /admin/trips/:id - Read-only trip details for monitoring
  .get("/admin/trips/:id", async ({ headers, params: { id }, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(id)) {
      set.status = 404;
      return { status: "error", message: "Perjalanan tidak ditemukan." };
    }

    try {
      const [trip] = await sql`
        SELECT
          t.id,
          t.trip_code,
          t.trip_name,
          t.destination,
          t.trip_type,
          t.start_date,
          t.end_date,
          t.description,
          t.created_at,
          t.updated_at,
          u.id AS owner_id,
          u.name AS owner_name,
          u.email AS owner_email,
          CASE
            WHEN t.end_date < CURRENT_DATE THEN 'completed'
            WHEN CURRENT_DATE >= t.start_date AND CURRENT_DATE <= t.end_date THEN 'ongoing'
            ELSE 'upcoming'
          END AS status
        FROM trips t
        LEFT JOIN users u ON u.id = t.user_id
        WHERE t.id = ${id}
        LIMIT 1
      `;

      if (!trip) {
        set.status = 404;
        return { status: "error", message: "Perjalanan tidak ditemukan." };
      }

      // Read-only related data
      const members = await sql`
        SELECT id, name, member_code, role, status, joined_at, created_at
        FROM trip_members
        WHERE trip_id = ${id}
        ORDER BY role DESC, joined_at ASC
      `;

      const itineraries = await sql`
        SELECT id, date, time, activity, location, description
        FROM itineraries
        WHERE trip_id = ${id}
        ORDER BY date ASC, time ASC NULLS LAST, id ASC
      `;

      const transportations = await sql`
        SELECT
          t.id,
          t.master_transportation_type_id,
          mtt.name AS type,
          mtt.name AS master_type_name,
          mtt.icon AS master_type_icon,
          t.provider,
          t.departure,
          t.destination,
          t.departure_time,
          t.arrival_time,
          t.description
        FROM transportations t
        JOIN master_transportation_types mtt ON mtt.id = t.master_transportation_type_id
        WHERE t.trip_id = ${id}
        ORDER BY t.departure_time ASC NULLS LAST, t.id ASC
      `;

      const budgetCategories = await sql`
        SELECT
          bc.id,
          bc.master_budget_category_id,
          mbc.name,
          bc.allocated_amount,
          bc.notes,
          (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE budget_category_id = bc.id) AS spent_amount
        FROM budget_categories bc
        JOIN master_budget_categories mbc ON mbc.id = bc.master_budget_category_id
        WHERE bc.trip_id = ${id}
        ORDER BY mbc.sort_order ASC, mbc.name ASC
      `;

      const [checklistCount] = await sql`
        SELECT COUNT(*)::int AS count FROM checklists WHERE trip_id = ${id}
      `;

      return {
        status: "success",
        data: {
          ...trip,
          members,
          itineraries,
          transportations,
          budgetCategories,
          totalChecklists: checklistCount?.count || 0,
        },
      };
    } catch (err: any) {
      console.error("[Admin Trip Detail Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat detail perjalanan." };
    }
  })

  // ── Log Aktivitas (Audit Log) ──────────────────────────────────────────────

  // GET /admin/activity-logs - List audit logs (paginated, filters)
  .get("/admin/activity-logs", async ({ headers, query, set }) => {
    const adminSession = requireAppAdmin(headers as Record<string, string | undefined>, set);
    if (!adminSession) {
      return { status: "error", message: "Akses ditolak. Endpoint ini khusus Administrator Aplikasi." };
    }

    try {
      const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || "20"), 10) || 20));
      const offset = (page - 1) * limit;
      const action = (query.action || "").trim();
      const entityType = (query.entity_type || "").trim();

      let actionCondition = sql``;
      if (action) {
        actionCondition = sql`AND action ILIKE ${'%' + action + '%'}`;
      }

      let entityCondition = sql``;
      if (entityType) {
        entityCondition = sql`AND entity_type = ${entityType}`;
      }

      const [totalRow] = await sql`
        SELECT COUNT(*)::int AS count
        FROM activity_logs
        WHERE 1=1 ${actionCondition} ${entityCondition}
      `;
      const total = totalRow?.count || 0;

      const logs = await sql`
        SELECT id, actor_id, actor_email, action, entity_type, entity_id, details, outcome, created_at
        FROM activity_logs
        WHERE 1=1 ${actionCondition} ${entityCondition}
        ORDER BY created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;

      return {
        status: "success",
        data: logs,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      };
    } catch (err: any) {
      console.error("[Admin Activity Logs Error]", err);
      set.status = 500;
      return { status: "error", message: "Gagal memuat log aktivitas." };
    }
  })

  .listen(3001);

console.log(`Elysia running on port ${app.server?.port}`);