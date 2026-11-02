import postgres from "postgres";

const DATABASE_URL = process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/holidayku_db";
const sql = postgres(DATABASE_URL);

async function main() {
  console.log("Adding default trigger functions for master_budget_category_id and master_transportation_type_id...");

  await sql.begin(async (tx) => {
    // 1. Trigger function for budget_categories
    await tx`
      CREATE OR REPLACE FUNCTION trg_set_default_master_budget_category()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.master_budget_category_id IS NULL THEN
          IF NEW.name ILIKE '%penginapan%' OR NEW.name ILIKE '%hotel%' OR NEW.name ILIKE '%akomodasi%' THEN
            SELECT id INTO NEW.master_budget_category_id FROM master_budget_categories WHERE LOWER(name) LIKE '%akomodasi%' LIMIT 1;
          ELSIF NEW.name ILIKE '%tiket%' OR NEW.name ILIKE '%wisata%' THEN
            SELECT id INTO NEW.master_budget_category_id FROM master_budget_categories WHERE LOWER(name) LIKE '%tiket%' LIMIT 1;
          ELSIF NEW.name ILIKE '%makan%' OR NEW.name ILIKE '%kuliner%' OR NEW.name ILIKE '%konsumsi%' OR NEW.name ILIKE '%jajan%' THEN
            SELECT id INTO NEW.master_budget_category_id FROM master_budget_categories WHERE LOWER(name) LIKE '%makanan%' LIMIT 1;
          ELSIF NEW.name ILIKE '%transport%' OR NEW.name ILIKE '%bensin%' THEN
            SELECT id INTO NEW.master_budget_category_id FROM master_budget_categories WHERE LOWER(name) LIKE '%transportasi%' LIMIT 1;
          ELSIF NEW.name ILIKE '%belanja%' OR NEW.name ILIKE '%oleh%' THEN
            SELECT id INTO NEW.master_budget_category_id FROM master_budget_categories WHERE LOWER(name) LIKE '%belanja%' LIMIT 1;
          ELSIF NEW.name ILIKE '%hiburan%' THEN
            SELECT id INTO NEW.master_budget_category_id FROM master_budget_categories WHERE LOWER(name) LIKE '%hiburan%' LIMIT 1;
          ELSE
            SELECT id INTO NEW.master_budget_category_id FROM master_budget_categories WHERE LOWER(name) LIKE '%lainnya%' LIMIT 1;
          END IF;

          -- Fallback if still null
          IF NEW.master_budget_category_id IS NULL THEN
            SELECT id INTO NEW.master_budget_category_id FROM master_budget_categories ORDER BY id ASC LIMIT 1;
          END IF;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `;

    await tx`
      DROP TRIGGER IF EXISTS trg_budget_categories_master_fk ON budget_categories;
    `;

    await tx`
      CREATE TRIGGER trg_budget_categories_master_fk
      BEFORE INSERT ON budget_categories
      FOR EACH ROW
      EXECUTE FUNCTION trg_set_default_master_budget_category();
    `;

    // 2. Trigger function for transportations
    await tx`
      CREATE OR REPLACE FUNCTION trg_set_default_master_transportation_type()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.master_transportation_type_id IS NULL THEN
          IF NEW.type ILIKE '%pesawat%' OR NEW.type ILIKE 'flight' THEN
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types WHERE LOWER(name) LIKE '%pesawat%' LIMIT 1;
          ELSIF NEW.type ILIKE '%kereta%' OR NEW.type ILIKE 'train' THEN
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types WHERE LOWER(name) LIKE '%kereta%' LIMIT 1;
          ELSIF NEW.type ILIKE '%bus%' THEN
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types WHERE LOWER(name) LIKE '%bus%' LIMIT 1;
          ELSIF NEW.type ILIKE '%kapal%' OR NEW.type ILIKE 'ferry' OR NEW.type ILIKE 'boat' THEN
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types WHERE LOWER(name) LIKE '%kapal%' LIMIT 1;
          ELSIF NEW.type ILIKE '%mobil%' OR NEW.type ILIKE 'car' THEN
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types WHERE LOWER(name) LIKE '%mobil%' LIMIT 1;
          ELSIF NEW.type ILIKE '%motor%' THEN
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types WHERE LOWER(name) LIKE '%motor%' LIMIT 1;
          ELSIF NEW.type ILIKE '%taksi%' OR NEW.type ILIKE '%ojek%' OR NEW.type ILIKE 'taxi' THEN
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types WHERE LOWER(name) LIKE '%taksi%' LIMIT 1;
          ELSE
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types WHERE LOWER(name) LIKE '%lainnya%' LIMIT 1;
          END IF;

          -- Fallback if still null
          IF NEW.master_transportation_type_id IS NULL THEN
            SELECT id INTO NEW.master_transportation_type_id FROM master_transportation_types ORDER BY id ASC LIMIT 1;
          END IF;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `;

    await tx`
      DROP TRIGGER IF EXISTS trg_transportations_master_fk ON transportations;
    `;

    await tx`
      CREATE TRIGGER trg_transportations_master_fk
      BEFORE INSERT ON transportations
      FOR EACH ROW
      EXECUTE FUNCTION trg_set_default_master_transportation_type();
    `;
  });

  console.log("✓ Master FK triggers created successfully.");
  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
