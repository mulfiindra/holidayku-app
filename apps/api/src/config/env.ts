import path from "path";
import fs from "fs";

export const isProduction = process.env.NODE_ENV === "production";

export const PORT = Number(process.env.PORT) || 3001;

// Default allowed CORS origins (never use wildcard '*' with credentials)
const DEFAULT_ALLOWED_ORIGINS = [
  "https://holidayku.mulfiindra.web.id",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
];

// Additional origins can be configured via comma-separated CORS_ORIGINS env var
const extraOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter((o) => o.length > 0 && o !== "*");

export const ALLOWED_ORIGINS: Array<string | RegExp> = [
  ...Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...extraOrigins])),
  /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/,
];

// Detect HTTPS either via NODE_ENV=production or reverse proxy / Cloudflare Tunnel header
export function isSecureRequest(headers?: Record<string, string | undefined>): boolean {
  if (isProduction) return true;
  const proto = headers?.["x-forwarded-proto"];
  if (!proto) return false;
  return proto.split(",")[0].trim().toLowerCase() === "https";
}

// Uploads directory for user avatars (resolves to apps/api/uploads/avatars)
export const UPLOAD_DIR = path.resolve(import.meta.dir, "../../uploads/avatars");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const MEMBER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
