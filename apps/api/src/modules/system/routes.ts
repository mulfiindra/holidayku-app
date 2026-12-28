import { Elysia } from "elysia";
import { sql } from "../../config/database";

export const systemRoutes = new Elysia()
  // Health check
  .get("/health", () => ({
    status: "ok",
    service: "holidayku-api",
    timestamp: new Date().toISOString(),
  }))

  // Database connectivity check
  .get("/db-check", async ({ set }) => {
    try {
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
    } catch (err) {
      console.error("[DB Check Error]", err);
      set.status = 503;
      return {
        status: "error",
        message: "Tidak dapat terhubung ke database PostgreSQL.",
      };
    }
  });
