
import { Elysia } from "elysia";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL belum dikonfigurasi");
}

const sql = postgres(databaseUrl);

const app = new Elysia()
  .get("/health", () => ({
    status: "ok",
    service: "holidayku-api",
  }))
  .get("/db-check", async () => {
    const [database] = await sql`
      SELECT current_database() AS name
    `;

    const tables = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `;

    return {
      status: "connected",
      database: database.name,
      tables: tables.map((table) => table.table_name),
    };
  })

  .get("/trips", async () => {
    const trips = await sql`
      SELECT *
      FROM trips
      LIMIT 100
    `;

    return {
      status: "success",
      count: trips.length,
      data: trips,
    };
  })

  .listen(3001);

console.log(`Elysia running on port ${app.server?.port}`);