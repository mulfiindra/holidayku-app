import postgres from "postgres";
import { randomBytes } from "crypto";

const DB_URL = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(DB_URL);

async function generateUniqueMemberCode(dbOrTx: any): Promise<string> {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 10; attempt++) {
    const bytes = randomBytes(6);
    let code = "MEM-";
    for (let i = 0; i < 6; i++) {
      code += chars[bytes[i] % chars.length];
    }
    const [existing] = await dbOrTx`
      SELECT id FROM trip_members WHERE member_code = ${code} LIMIT 1
    `;
    if (!existing) return code;
  }
  return `MEM-${randomBytes(4).toString("hex").toUpperCase()}`;
}

async function backfill() {
  console.log("1. Checking trips without an admin row in trip_members...");
  const missingTrips = await sql`
    SELECT t.id, t.trip_name, t.user_id, u.name as user_name
    FROM trips t
    JOIN users u ON u.id = t.user_id
    LEFT JOIN trip_members tm ON tm.trip_id = t.id AND tm.role = 'admin'
    WHERE tm.id IS NULL
  `;

  console.log(`Found ${missingTrips.length} trips needing admin row.`);
  for (const t of missingTrips) {
    const code = await generateUniqueMemberCode(sql);
    console.log(`Backfilling trip: ${t.trip_name} (${t.id}) with owner ${t.user_name} and code ${code}`);
    await sql`
      INSERT INTO trip_members (trip_id, user_id, name, member_code, role, status, joined_at, created_at, updated_at)
      VALUES (${t.id}, ${t.user_id}, ${t.user_name}, ${code}, 'admin', 'active', NOW(), NOW(), NOW())
      ON CONFLICT (trip_id, user_id) DO NOTHING
    `;
  }

  console.log("2. Checking existing admin rows with NULL member_code...");
  const adminsWithoutCode = await sql`
    SELECT id, trip_id, name FROM trip_members
    WHERE role = 'admin' AND member_code IS NULL
  `;

  console.log(`Found ${adminsWithoutCode.length} admin rows needing access code.`);
  for (const a of adminsWithoutCode) {
    const code = await generateUniqueMemberCode(sql);
    console.log(`Assigning code ${code} to admin ${a.name} (${a.id})`);
    await sql`
      UPDATE trip_members
      SET member_code = ${code}, updated_at = NOW()
      WHERE id = ${a.id}
    `;
  }

  console.log("Backfill completed successfully.");
  await sql.end();
}

backfill().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});
