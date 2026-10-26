import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL || "postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku";
const sql = postgres(databaseUrl);

async function runMigration() {
  console.log("=== Migration: Create activity_logs and master data tables ===");

  await sql.begin(async (tx) => {
    // 1. Activity Logs table
    console.log("1. Creating activity_logs table...");
    await tx`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
        actor_email VARCHAR(255),
        action VARCHAR(100) NOT NULL,
        entity_type VARCHAR(50),
        entity_id VARCHAR(255),
        details JSONB,
        outcome VARCHAR(20) NOT NULL DEFAULT 'success',
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      )
    `;

    await tx`CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC)`;
    await tx`CREATE INDEX IF NOT EXISTS idx_activity_logs_actor_id ON activity_logs(actor_id)`;
    await tx`CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON activity_logs(action)`;
    await tx`CREATE INDEX IF NOT EXISTS idx_activity_logs_entity_type ON activity_logs(entity_type)`;

    // 2. Master Budget Category Templates (global reference data)
    console.log("2. Creating master_budget_categories table...");
    await tx`
      CREATE TABLE IF NOT EXISTS master_budget_categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL,
        description VARCHAR(500),
        is_active BOOLEAN NOT NULL DEFAULT true,
        sort_order INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_master_budget_categories_name UNIQUE (name)
      )
    `;

    await tx`CREATE INDEX IF NOT EXISTS idx_master_budget_categories_active ON master_budget_categories(is_active)`;

    // 3. Master Transportation Types (global reference data)
    console.log("3. Creating master_transportation_types table...");
    await tx`
      CREATE TABLE IF NOT EXISTS master_transportation_types (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(50) NOT NULL,
        icon VARCHAR(50),
        is_active BOOLEAN NOT NULL DEFAULT true,
        sort_order INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_master_transportation_types_name UNIQUE (name)
      )
    `;

    await tx`CREATE INDEX IF NOT EXISTS idx_master_transport_types_active ON master_transportation_types(is_active)`;

    // 4. App Settings (key-value store for global settings)
    console.log("4. Creating app_settings table...");
    await tx`
      CREATE TABLE IF NOT EXISTS app_settings (
        key VARCHAR(100) PRIMARY KEY,
        value TEXT,
        description VARCHAR(500),
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
      )
    `;

    // 5. Seed default master data
    console.log("5. Seeding default master budget categories...");
    const defaultBudgetCategories = [
      { name: "Akomodasi", description: "Biaya penginapan, hotel, villa, atau homestay", sort: 1 },
      { name: "Transportasi", description: "Biaya transportasi lokal, taksi, ojek online, sewa kendaraan", sort: 2 },
      { name: "Makanan & Minuman", description: "Biaya makan, minum, dan jajanan selama perjalanan", sort: 3 },
      { name: "Tiket & Wisata", description: "Biaya tiket masuk wisata, atraksi, tur, dan aktivitas", sort: 4 },
      { name: "Belanja & Oleh-oleh", description: "Biaya belanja dan oleh-oleh untuk kenang-kenangan", sort: 5 },
      { name: "Lainnya", description: "Pengeluaran lainnya yang tidak masuk kategori di atas", sort: 6 },
    ];

    for (const cat of defaultBudgetCategories) {
      await tx`
        INSERT INTO master_budget_categories (name, description, sort_order)
        VALUES (${cat.name}, ${cat.description}, ${cat.sort})
        ON CONFLICT (name) DO NOTHING
      `;
    }

    console.log("6. Seeding default master transportation types...");
    const defaultTransportTypes = [
      { name: "Pesawat", icon: "Plane", sort: 1 },
      { name: "Kereta Api", icon: "Train", sort: 2 },
      { name: "Bus", icon: "Bus", sort: 3 },
      { name: "Kapal Laut", icon: "Ship", sort: 4 },
      { name: "Mobil", icon: "Car", sort: 5 },
      { name: "Motor", icon: "Bike", sort: 6 },
      { name: "Taksi/Ojek Online", icon: "Car", sort: 7 },
      { name: "Lainnya", icon: "MoreHorizontal", sort: 8 },
    ];

    for (const t of defaultTransportTypes) {
      await tx`
        INSERT INTO master_transportation_types (name, icon, sort_order)
        VALUES (${t.name}, ${t.icon}, ${t.sort})
        ON CONFLICT (name) DO NOTHING
      `;
    }

    // 6. Seed default app settings
    console.log("7. Seeding default app settings...");
    await tx`
      INSERT INTO app_settings (key, value, description)
      VALUES ('app_name', 'Holidayku', 'Nama aplikasi yang ditampilkan')
      ON CONFLICT (key) DO NOTHING
    `;
    await tx`
      INSERT INTO app_settings (key, value, description)
      VALUES ('max_members_per_trip', '50', 'Maksimal jumlah anggota per trip')
      ON CONFLICT (key) DO NOTHING
    `;
    await tx`
      INSERT INTO app_settings (key, value, description)
      VALUES ('max_personal_checklists', '5', 'Maksimal jumlah checklist pribadi per member')
      ON CONFLICT (key) DO NOTHING
    `;
  });

  console.log("\nMigration executed successfully!");

  // Verify tables
  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `;
  console.log("\nAll tables:");
  console.table(tables);

  await sql.end();
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
