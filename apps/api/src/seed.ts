import postgres from "postgres";
import bcrypt from "bcryptjs";
import { validateDatabaseTarget } from "../scripts/db-target-validator";

/**
 * Holidayku — Development/Staging Seed Script
 *
 * Safety & Security Policies:
 *   - Strictly validates target database (host, protocol, db name).
 *   - Requires CONFIRM_REMOTE_DB=YES for remote database targets.
 *   - Requires ALLOW_PRODUCTION_SEED=true in NODE_ENV=production.
 *   - If account exists with role 'app_admin', does not overwrite password without ALLOW_ADMIN_PASSWORD_RESET=true.
 *   - If account exists with role 'user', refuses privilege escalation.
 *   - Never logs plaintext passwords or database credentials.
 */

// 1. Validate target database before initiating any connection
const targetInfo = validateDatabaseTarget({ actionType: "seed" });

const sql = postgres(targetInfo.rawUrl, { max: 1 });

async function seed() {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@holidayku.dev";
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || "Admin Holidayku";

  console.log(`[Seed] Target database: ${targetInfo.sanitizedTarget}`);
  console.log(`[Seed] Environment:     ${targetInfo.isProduction ? "PRODUCTION" : "DEVELOPMENT"}`);
  console.log(`[Seed] Host Type:       ${targetInfo.isLocal ? "LOCAL" : "REMOTE"}`);
  console.log(`[Seed] Checking admin user (${adminEmail})...`);

  const normalizedEmail = adminEmail.trim().toLowerCase();

  const existing = await sql`
    SELECT id, email, role FROM users WHERE LOWER(email) = ${normalizedEmail}
    LIMIT 1
  `;

  if (existing.length > 0) {
    const existingUser = existing[0];
    console.log(`[Seed] User already exists (id: ${existingUser.id}, role: '${existingUser.role}').`);

    if (existingUser.role !== "app_admin") {
      console.error(
        `❌ [Seed] Refusing privilege escalation: Email "${normalizedEmail}" belongs to a normal '${existingUser.role}' user.`
      );
      await sql.end();
      process.exit(1);
    }

    const allowReset = process.env.ALLOW_ADMIN_PASSWORD_RESET === "true";
    if (allowReset && adminPassword) {
      if (adminPassword.length < 8) {
        console.error("❌ [Seed] ERROR: ADMIN_PASSWORD must be at least 8 characters.");
        await sql.end();
        process.exit(1);
      }
      console.log(`[Seed] ALLOW_ADMIN_PASSWORD_RESET=true detected. Updating password...`);
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await sql`
        UPDATE users 
        SET password = ${hashedPassword}, name = ${adminName}, updated_at = NOW()
        WHERE id = ${existingUser.id}
      `;
      console.log(`[Seed] Admin user password updated successfully.`);
    } else {
      console.log(`[Seed] Existing admin password preserved. Set ALLOW_ADMIN_PASSWORD_RESET=true and ADMIN_PASSWORD to overwrite.`);
    }
  } else {
    if (!adminPassword || adminPassword.length < 8) {
      console.error("❌ [Seed] ERROR: ADMIN_PASSWORD environment variable (min 8 chars) is required to create a new admin.");
      await sql.end();
      process.exit(1);
    }
    console.log(`[Seed] Creating new admin user...`);
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    await sql`
      INSERT INTO users (name, email, password, role, created_at, updated_at)
      VALUES (${adminName}, ${normalizedEmail}, ${hashedPassword}, 'app_admin', NOW(), NOW())
    `;
    console.log(`[Seed] Admin user created successfully!`);
  }

  await sql.end();
  console.log(`[Seed] Completed.`);
}

seed().catch(async (err) => {
  console.error("❌ [Seed] Fatal Error:", err?.message || err);
  await sql.end();
  process.exit(1);
});
