import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import postgres from "postgres";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL belum dikonfigurasi");
}

const sql = postgres(databaseUrl);

// ── In-Memory Session Store ──────────────────────────────────────────────────
// Session store with token-based lookup, cryptographic IDs, and 7-day expiration.
interface SessionData {
  userId: string;
  name: string;
  email: string;
  createdAt: number;
  expiresAt: number;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const sessions = new Map<string, SessionData>();

function createSession(user: { id: string; name: string; email: string }): { token: string; session: SessionData } {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  const session: SessionData = {
    userId: user.id,
    name: user.name,
    email: user.email,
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
        SELECT id, name, email, password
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