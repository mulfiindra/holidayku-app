import postgres from "postgres";
import bcrypt from "bcryptjs";
import { validateDatabaseTarget } from "./db-target-validator";

/**
 * Idempotent seed script for Application Admin account.
 *
 * Reads configuration from environment variables:
 *   DATABASE_URL       - PostgreSQL connection URL (Required, validated)
 *   APP_ADMIN_NAME     - Full name for the admin account (Required)
 *   APP_ADMIN_EMAIL    - Email address for the admin account (Required)
 *   APP_ADMIN_PASSWORD - Password, min 8 chars (Required)
 *
 * Safety & Security Policies:
 *   - Strictly validates target database (host, protocol, db name).
 *   - Requires CONFIRM_REMOTE_DB=YES for non-local database targets.
 *   - Requires ALLOW_PRODUCTION_SEED=true in NODE_ENV=production.
 *   - If the account does not exist, creates it with role 'app_admin'.
 *   - If the account already exists with role 'app_admin', does nothing (does NOT reset password).
 *   - If the email belongs to an existing 'user' account, fails safely to prevent privilege escalation.
 *   - Never logs plaintext passwords or database credentials.
 */

// 1. Validate target database before initiating any connection
const targetInfo = validateDatabaseTarget({ actionType: "seed" });

const sql = postgres(targetInfo.rawUrl, { max: 1 });

async function seedAppAdmin() {
  const adminName = process.env.APP_ADMIN_NAME;
  const adminEmail = process.env.APP_ADMIN_EMAIL;
  const adminPassword = process.env.APP_ADMIN_PASSWORD;

  console.log("=== APPLICATION ADMIN PROVISIONING ===");
  console.log(`Target Database: ${targetInfo.sanitizedTarget}`);
  console.log(`Environment:     ${targetInfo.isProduction ? "PRODUCTION" : "DEVELOPMENT"}`);
  console.log(`Host Type:       ${targetInfo.isLocal ? "LOCAL" : "REMOTE"}`);

  // Validate required environment variables
  if (!adminName || !adminName.trim()) {
    console.error("❌ ERROR: APP_ADMIN_NAME environment variable is required.");
    await sql.end();
    process.exit(1);
  }

  if (!adminEmail || !adminEmail.trim()) {
    console.error("❌ ERROR: APP_ADMIN_EMAIL environment variable is required.");
    await sql.end();
    process.exit(1);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(adminEmail.trim())) {
    console.error("❌ ERROR: APP_ADMIN_EMAIL is not a valid email address.");
    await sql.end();
    process.exit(1);
  }

  if (!adminPassword || adminPassword.length < 8) {
    console.error("❌ ERROR: APP_ADMIN_PASSWORD must be at least 8 characters.");
    await sql.end();
    process.exit(1);
  }

  const normalizedEmail = adminEmail.trim().toLowerCase();
  const trimmedName = adminName.trim();

  console.log(`Checking for existing account with email: ${normalizedEmail}`);

  // Check if a user with this email already exists
  const existing = await sql`
    SELECT id, email, role FROM users
    WHERE LOWER(email) = ${normalizedEmail}
    LIMIT 1
  `;

  if (existing.length > 0) {
    const existingUser = existing[0];

    if (existingUser.role === "app_admin") {
      console.log(`ℹ️ Application Admin account already exists (id: ${existingUser.id}).`);
      console.log(`   Password was NOT reset. To change the password, use the application's password-change feature.`);
      await sql.end();
      return;
    }

    // Email belongs to a normal 'user' account — refuse to escalate
    console.error(`❌ ERROR: Email "${normalizedEmail}" is already registered as a normal user account (role: '${existingUser.role}').`);
    console.error(`   Refusing to escalate privileges. Use a different email for the Application Admin account.`);
    await sql.end();
    process.exit(1);
  }

  // Create the new app_admin account
  console.log(`Creating Application Admin account...`);

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  try {
    const [newAdmin] = await sql`
      INSERT INTO users (name, email, password, role, created_at, updated_at)
      VALUES (${trimmedName}, ${normalizedEmail}, ${hashedPassword}, 'app_admin', NOW(), NOW())
      RETURNING id, name, email, role
    `;

    console.log(`✅ Application Admin account created successfully!`);
    console.log(`  ID:    ${newAdmin.id}`);
    console.log(`  Name:  ${newAdmin.name}`);
    console.log(`  Email: ${newAdmin.email}`);
    console.log(`  Role:  ${newAdmin.role}`);
  } catch (err: any) {
    if (err?.code === "23505") {
      console.error(`❌ ERROR: Email "${normalizedEmail}" already exists (race condition). No account created.`);
    } else {
      console.error("❌ ERROR creating Application Admin account:", err);
    }
    await sql.end();
    process.exit(1);
  }

  await sql.end();
}

seedAppAdmin().catch(async (err) => {
  console.error("❌ Fatal error:", err);
  await sql.end();
  process.exit(1);
});
