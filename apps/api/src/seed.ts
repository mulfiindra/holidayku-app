import postgres from "postgres";
import bcrypt from "bcryptjs";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl);

async function seed() {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@holidayku.dev";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123456";
  const adminName = process.env.ADMIN_NAME || "Admin Holidayku";

  console.log(`[Seed] Checking admin user (${adminEmail})...`);

  const existing = await sql`
    SELECT id, email FROM users WHERE email = ${adminEmail}
  `;

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  if (existing.length > 0) {
    console.log(`[Seed] Admin user already exists. Updating password...`);
    await sql`
      UPDATE users 
      SET password = ${hashedPassword}, name = ${adminName}, updated_at = NOW()
      WHERE email = ${adminEmail}
    `;
    console.log(`[Seed] Admin user updated successfully!`);
  } else {
    console.log(`[Seed] Creating new admin user...`);
    await sql`
      INSERT INTO users (name, email, password, created_at, updated_at)
      VALUES (${adminName}, ${adminEmail}, ${hashedPassword}, NOW(), NOW())
    `;
    console.log(`[Seed] Admin user created successfully!`);
  }

  await sql.end();
  console.log(`[Seed] Done! You can log in with:`);
  console.log(`Email:    ${adminEmail}`);
  console.log(`Password: ${adminPassword}`);
}

seed().catch((err) => {
  console.error("[Seed] Error:", err);
  process.exit(1);
});
