import { sql } from "../config/database";
import {
  ACTIVITY_LOG_RETENTION_DAYS,
  ACTIVITY_LOG_CLEANUP_INTERVAL_MS,
} from "../config/env";

export interface LogActivityParams {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  details?: any;
  outcome?: "success" | "failure";
}

const DEFAULT_THROTTLE_MS = 60 * 60 * 1000; // 1 hour
let lastCleanupAt = 0;
let activeCleanupPromise: Promise<number> | null = null;

/**
 * Deletes activity_logs entries older than the configured retention window (default: 30 days).
 */
export async function cleanupExpiredActivityLogs(
  retentionDays: number = ACTIVITY_LOG_RETENTION_DAYS,
  db: typeof sql = sql
): Promise<number> {
  try {
    const safeDays = Math.max(1, Math.floor(retentionDays));
    const result = await db`
      DELETE FROM activity_logs
      WHERE created_at < NOW() - make_interval(days => ${safeDays})
    `;
    const deletedCount = result?.count ?? 0;
    if (deletedCount > 0) {
      console.log(
        `[ActivityLog Cleanup] Deleted ${deletedCount} expired activity log(s) older than ${safeDays} days.`
      );
    }
    return deletedCount;
  } catch (err) {
    console.error("[ActivityLog Cleanup Error]", err);
    return 0;
  }
}

/**
 * Throttled helper that runs expired log cleanup at most once per minIntervalMs
 * and deduplicates concurrent invocations.
 */
export async function maybeCleanupExpiredActivityLogs(
  minIntervalMs: number = DEFAULT_THROTTLE_MS,
  now: number = Date.now(),
  cleanupFn: () => Promise<number> = () => cleanupExpiredActivityLogs()
): Promise<number | null> {
  if (activeCleanupPromise) {
    return activeCleanupPromise;
  }
  if (lastCleanupAt > 0 && now - lastCleanupAt < minIntervalMs) {
    return null;
  }

  lastCleanupAt = now;
  activeCleanupPromise = (async () => {
    try {
      return await cleanupFn();
    } finally {
      activeCleanupPromise = null;
    }
  })();

  return activeCleanupPromise;
}

/**
 * Resets internal throttle state (used in automated unit tests).
 */
export function resetActivityLogCleanupThrottle() {
  lastCleanupAt = 0;
  activeCleanupPromise = null;
}

/**
 * Starts the periodic background cleanup job on API boot (every 6 hours by default).
 */
export function startActivityLogCleanupScheduler(
  intervalMs: number = ACTIVITY_LOG_CLEANUP_INTERVAL_MS
): () => void {
  // Run once on startup without blocking server listen
  void maybeCleanupExpiredActivityLogs(0);

  const timer = setInterval(() => {
    void maybeCleanupExpiredActivityLogs(0);
  }, intervalMs);

  // Prevent timer from keeping short-lived CLI/test processes alive
  if (typeof timer === "object" && timer !== null && "unref" in timer && typeof timer.unref === "function") {
    timer.unref();
  }

  return () => clearInterval(timer);
}

export async function logActivity(params: LogActivityParams) {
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
    void maybeCleanupExpiredActivityLogs();
  } catch (err) {
    console.error("[ActivityLog Error]", err);
  }
}
