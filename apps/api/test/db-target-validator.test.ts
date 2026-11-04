import { describe, it, expect } from "bun:test";
import {
  validateDatabaseTarget,
  getSanitizedDbTarget,
} from "../scripts/db-target-validator";

describe("Database Target Validator Unit Tests", () => {
  it("1. Fails when DATABASE_URL is missing or empty", () => {
    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: { DATABASE_URL: "" },
        exitOnError: false,
      })
    ).toThrow("DATABASE_URL environment variable is required.");
  });

  it("2. Fails when protocol is not postgres or postgresql", () => {
    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: { DATABASE_URL: "mysql://user:pass@localhost:3306/db_name" },
        exitOnError: false,
      })
    ).toThrow("Invalid DATABASE_URL protocol 'mysql:'. Only 'postgres:' and 'postgresql:' are allowed.");

    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: { DATABASE_URL: "http://user:pass@localhost:5432/db_name" },
        exitOnError: false,
      })
    ).toThrow("Invalid DATABASE_URL protocol 'http:'. Only 'postgres:' and 'postgresql:' are allowed.");
  });

  it("3. Fails when database name is missing", () => {
    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: { DATABASE_URL: "postgres://user:pass@localhost:5432" },
        exitOnError: false,
      })
    ).toThrow("DATABASE_URL must specify a valid database name");

    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: { DATABASE_URL: "postgres://user:pass@localhost:5432/" },
        exitOnError: false,
      })
    ).toThrow("DATABASE_URL must specify a valid database name");
  });

  it("4. Allows localhost and 127.0.0.1 in development without extra flags", () => {
    const res1 = validateDatabaseTarget({
      actionType: "init",
      env: { DATABASE_URL: "postgres://user:pass@localhost:5432/db_holidayku" },
      exitOnError: false,
    });
    expect(res1.isLocal).toBe(true);
    expect(res1.database).toBe("db_holidayku");
    expect(res1.hostname).toBe("localhost");

    const res2 = validateDatabaseTarget({
      actionType: "init",
      env: { DATABASE_URL: "postgresql://user:pass@127.0.0.1:5432/db_holidayku" },
      exitOnError: false,
    });
    expect(res2.isLocal).toBe(true);
    expect(res2.hostname).toBe("127.0.0.1");
  });

  it("5. Blocks remote database when CONFIRM_REMOTE_DB is not 'YES'", () => {
    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: { DATABASE_URL: "postgres://user:pass@db.neon.tech:5432/prod_db" },
        exitOnError: false,
      })
    ).toThrow("Target database is NON-LOCAL");

    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: {
          DATABASE_URL: "postgres://user:pass@db.neon.tech:5432/prod_db",
          CONFIRM_REMOTE_DB: "true", // must be exactly "YES"
        },
        exitOnError: false,
      })
    ).toThrow("Set CONFIRM_REMOTE_DB=YES in your environment to proceed.");
  });

  it("6. Allows remote database when CONFIRM_REMOTE_DB=YES in development", () => {
    const res = validateDatabaseTarget({
      actionType: "init",
      env: {
        DATABASE_URL: "postgres://user:pass@db.neon.tech:5432/prod_db",
        CONFIRM_REMOTE_DB: "YES",
      },
      exitOnError: false,
    });
    expect(res.isLocal).toBe(false);
    expect(res.hostname).toBe("db.neon.tech");
    expect(res.database).toBe("prod_db");
  });

  it("7. Blocks init in production when CONFIRM_PRODUCTION_INIT is missing or incorrect", () => {
    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: {
          DATABASE_URL: "postgres://user:pass@localhost:5432/db_holidayku",
          NODE_ENV: "production",
        },
        exitOnError: false,
      })
    ).toThrow("Database initialization is BLOCKED in production (NODE_ENV=production).");

    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: {
          DATABASE_URL: "postgres://user:pass@localhost:5432/db_holidayku",
          NODE_ENV: "production",
          CONFIRM_PRODUCTION_INIT: "yes", // Must be exact "YES_I_AM_SURE"
        },
        exitOnError: false,
      })
    ).toThrow("set CONFIRM_PRODUCTION_INIT=YES_I_AM_SURE");
  });

  it("8. Allows init in production when CONFIRM_PRODUCTION_INIT=YES_I_AM_SURE", () => {
    const res = validateDatabaseTarget({
      actionType: "init",
      env: {
        DATABASE_URL: "postgres://user:pass@localhost:5432/db_holidayku",
        NODE_ENV: "production",
        CONFIRM_PRODUCTION_INIT: "YES_I_AM_SURE",
      },
      exitOnError: false,
    });
    expect(res.isProduction).toBe(true);
  });

  it("9. Remote confirmation alone does NOT satisfy production confirmation", () => {
    expect(() =>
      validateDatabaseTarget({
        actionType: "init",
        env: {
          DATABASE_URL: "postgres://user:pass@remote-db.com:5432/db_holidayku",
          NODE_ENV: "production",
          CONFIRM_REMOTE_DB: "YES", // remote confirmed, but production not confirmed
        },
        exitOnError: false,
      })
    ).toThrow("Database initialization is BLOCKED in production");
  });

  it("10. Both remote and production confirmations are required for remote production init", () => {
    const res = validateDatabaseTarget({
      actionType: "init",
      env: {
        DATABASE_URL: "postgres://user:pass@remote-db.com:5432/db_holidayku",
        NODE_ENV: "production",
        CONFIRM_REMOTE_DB: "YES",
        CONFIRM_PRODUCTION_INIT: "YES_I_AM_SURE",
      },
      exitOnError: false,
    });
    expect(res.isLocal).toBe(false);
    expect(res.isProduction).toBe(true);
  });

  it("11. Blocks seed in production unless ALLOW_PRODUCTION_SEED=true", () => {
    expect(() =>
      validateDatabaseTarget({
        actionType: "seed",
        env: {
          DATABASE_URL: "postgres://user:pass@localhost:5432/db_holidayku",
          NODE_ENV: "production",
        },
        exitOnError: false,
      })
    ).toThrow("Database seeding is BLOCKED in production (NODE_ENV=production).");

    const res = validateDatabaseTarget({
      actionType: "seed",
      env: {
        DATABASE_URL: "postgres://user:pass@localhost:5432/db_holidayku",
        NODE_ENV: "production",
        ALLOW_PRODUCTION_SEED: "true",
      },
      exitOnError: false,
    });
    expect(res.isProduction).toBe(true);
  });

  it("12. Sanitizes target connection string and hides password", () => {
    const sanitized = getSanitizedDbTarget("postgres://admin_user:SuperSecretPassword123@db.prod.internal:5432/holidayku_live");
    expect(sanitized).toBe("postgres://admin_user:***@db.prod.internal:5432/holidayku_live");
    expect(sanitized.includes("SuperSecretPassword123")).toBe(false);
  });
});

