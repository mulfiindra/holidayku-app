/**
 * Holidayku — Database Target Connection Validator
 *
 * Enforces strict safety policies on DATABASE_URL before any script
 * initiates a connection or executes queries against PostgreSQL.
 *
 * Rules:
 *   1. DATABASE_URL is strictly required.
 *   2. Protocol must be 'postgres:' or 'postgresql:'.
 *   3. Hostname must be present.
 *   4. Database name must be present and non-empty.
 *   5. Local hosts ('localhost', '127.0.0.1', '::1') are treated as local.
 *   6. Non-local / remote hosts require CONFIRM_REMOTE_DB=YES.
 *   7. NODE_ENV=production requires explicit confirmation:
 *        - Action 'init': CONFIRM_PRODUCTION_INIT=YES_I_AM_SURE
 *        - Action 'seed': ALLOW_PRODUCTION_SEED=true
 *      Remote confirmation alone does NOT satisfy production confirmation.
 *   8. Credentials (passwords) are strictly redacted from logs and errors.
 */

export type DbActionType = "init" | "seed";

export interface DbValidationOptions {
  actionType: DbActionType;
  env?: NodeJS.ProcessEnv;
  exitOnError?: boolean;
}

export interface DbValidationResult {
  sanitizedTarget: string;
  isLocal: boolean;
  isProduction: boolean;
  hostname: string;
  database: string;
  rawUrl: string;
}

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1"]);

/**
 * Redacts passwords from a PostgreSQL URL string.
 */
export function getSanitizedDbTarget(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    const user = parsed.username ? `${parsed.username}:***@` : "***@";
    const port = parsed.port ? `:${parsed.port}` : "";
    return `${parsed.protocol}//${user}${parsed.hostname}${port}${parsed.pathname}`;
  } catch {
    return "[sanitized connection string]";
  }
}

/**
 * Validates the database target against safety constraints.
 * Throws an Error or exits process based on options.exitOnError.
 */
export function validateDatabaseTarget(options: DbValidationOptions): DbValidationResult {
  const env = options.env || process.env;
  const exitOnError = options.exitOnError ?? true;

  function fail(message: string): never {
    console.error(`❌ [DB Safety] ${message}`);
    if (exitOnError) {
      process.exit(1);
    }
    throw new Error(message);
  }

  const rawUrl = env.DATABASE_URL;
  if (!rawUrl || !rawUrl.trim()) {
    fail("DATABASE_URL environment variable is required.");
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    fail("DATABASE_URL is not a valid URL format.");
  }

  // 1. Protocol check
  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    fail(
      `Invalid DATABASE_URL protocol '${parsed.protocol}'. Only 'postgres:' and 'postgresql:' are allowed.`
    );
  }

  // 2. Hostname check
  if (!parsed.hostname || !parsed.hostname.trim()) {
    fail("DATABASE_URL must specify a valid hostname.");
  }

  // 3. Database name check
  const dbName = parsed.pathname.replace(/^\/+/, "").trim();
  if (!dbName) {
    fail("DATABASE_URL must specify a valid database name (pathname cannot be empty).");
  }

  const sanitizedTarget = getSanitizedDbTarget(rawUrl);
  const hostname = parsed.hostname.toLowerCase();
  const isLocal = LOCAL_HOSTNAMES.has(hostname);
  const isProduction = env.NODE_ENV === "production";

  // 4. Non-local / Remote check
  if (!isLocal) {
    const confirmRemote = env.CONFIRM_REMOTE_DB === "YES";
    if (!confirmRemote) {
      fail(
        `Target database is NON-LOCAL (${sanitizedTarget}).\n` +
          `   Operating on remote databases requires explicit confirmation.\n` +
          `   Set CONFIRM_REMOTE_DB=YES in your environment to proceed.`
      );
    }
  }

  // 5. Production environment check
  if (isProduction) {
    if (options.actionType === "init") {
      const confirmProdInit = env.CONFIRM_PRODUCTION_INIT === "YES_I_AM_SURE";
      if (!confirmProdInit) {
        fail(
          `Database initialization is BLOCKED in production (NODE_ENV=production).\n` +
            `   Target: ${sanitizedTarget}\n` +
            `   To execute baseline initialization in production, set CONFIRM_PRODUCTION_INIT=YES_I_AM_SURE.`
        );
      }
    } else if (options.actionType === "seed") {
      const allowProdSeed = env.ALLOW_PRODUCTION_SEED === "true";
      if (!allowProdSeed) {
        fail(
          `Database seeding is BLOCKED in production (NODE_ENV=production).\n` +
            `   Target: ${sanitizedTarget}\n` +
            `   To execute admin seeding in production, set ALLOW_PRODUCTION_SEED=true.`
        );
      }
    }
  }

  return {
    sanitizedTarget,
    isLocal,
    isProduction,
    hostname,
    database: dbName,
    rawUrl,
  };
}

