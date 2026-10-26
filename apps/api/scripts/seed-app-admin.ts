import postgres from "postgres";
import bcrypt from "bcryptjs";

/**
 * Idempotent seed script for Application Admin account.
 *
 * Reads configuration from environment variables:
 *   APP_ADMIN_NAME     - Full name for the admin account
 *   APP_ADMIN_EMAIL    - Email address for the admin account
 *   APP_ADMIN_PASSWORD - Password (min 8 chars)
 *
 * Behavior:
 *   - If the account does not exist, creates it with role 'app_admin'.
 *   - If the account already exists with role 'app_admin', does nothing (does NOT reset password).
 *   - If the email belongs to an existing 'user' account, fails safely to prevent privilege escalation.
 *   - Never logs the plaintext password.
 */

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl);

async function seedAppAdmin() {
  const adminName = process.env.APP_ADMIN_NAME;
  const adminEmail = process.env.APP_ADMIN_EMAIL;
  const adminPassword = process.env.APP_ADMIN_PASSWORD;

  // Validate required environment variables
  if (!adminName || !adminName.trim()) {
    console.error("[Seed] ERROR: APP_ADMIN_NAME environment variable is required.");
    process.exit(1);
  }

  if (!adminEmail || !adminEmail.trim()) {
    console.error("[Seed] ERROR: APP_ADMIN_EMAIL environment variable is required.");
    process.exit(1);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(adminEmail.trim())) {
    console.error("[Seed] ERROR: APP_ADMIN_EMAIL is not a valid email address.");
    process.exit(1);
  }

  if (!adminPassword || adminPassword.length < 8) {
    console.error("[Seed] ERROR: APP_ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }

  const normalizedEmail = adminEmail.trim().toLowerCase();
  const trimmedName = adminName.trim();

  console.log(`[Seed] Checking for existing account with email: ${normalizedEmail}`);

  // Check if a user with this email already exists
  const existing = await sql`
    SELECT id, email, role FROM users
    WHERE LOWER(email) = ${normalizedEmail}
    LIMIT 1
  `;

  if (existing.length > 0) {
    const existingUser = existing[0];

    if (existingUser.role === "app_admin") {
      console.log(`[Seed] Application Admin account already exists (id: ${existingUser.id}).`);
      console.log(`[Seed] Password was NOT reset. To change the password, use the application's password-change feature.`);
      await sql.end();
      return;
    }

    // Email belongs to a normal 'user' account — refuse to escalate
    console.error(`[Seed] ERROR: Email "${normalizedEmail}" is already registered as a normal user account (role: '${existingUser.role}').`);
    console.error(`[Seed] Refusing to escalate privileges. Use a different email for the Application Admin account.`);
    await sql.end();
    process.exit(1);
  }

  // Create the new app_admin account
  console.log(`[Seed] Creating Application Admin account...`);

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  try {
    const [newAdmin] = await sql`
      INSERT INTO users (name, email, password, role, created_at, updated_at)
      VALUES (${trimmedName}, ${normalizedEmail}, ${hashedPassword}, 'app_admin', NOW(), NOW())
      RETURNING id, name, email, role
    `;

    console.log(`[Seed] Application Admin account created successfully!`);
    console.log(`  ID:    ${newAdmin.id}`);
    console.log(`  Name:  ${newAdmin.name}`);
    console.log(`  Email: ${newAdmin.email}`);
    console.log(`  Role:  ${newAdmin.role}`);
  } catch (err: any) {
    if (err?.code === "23505") {
      console.error(`[Seed] ERROR: Email "${normalizedEmail}" already exists (race condition). No account created.`);
    } else {
      console.error("[Seed] ERROR creating Application Admin account:", err);
    }
    await sql.end();
    process.exit(1);
  }

  await sql.end();
}

seedAppAdmin().catch((err) => {
  console.error("[Seed] Fatal error:", err);
  process.exit(1);
});
