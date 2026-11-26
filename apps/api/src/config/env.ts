import path from "path";
import fs from "fs";

export const isProduction = process.env.NODE_ENV === "production";

// Uploads directory for user avatars (resolves to apps/api/uploads/avatars)
export const UPLOAD_DIR = path.resolve(import.meta.dir, "../../uploads/avatars");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const MEMBER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const ACTIVITY_LOG_RETENTION_DAYS = 30;
export const ACTIVITY_LOG_CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

