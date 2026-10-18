BEGIN;

-- 1. DROP SEMUA FOREIGN KEY CONSTRAINTS
ALTER TABLE trip_members DROP CONSTRAINT IF EXISTS trip_members_trip_id_fkey;
ALTER TABLE trip_members DROP CONSTRAINT IF EXISTS trip_members_user_id_fkey;
ALTER TABLE itineraries DROP CONSTRAINT IF EXISTS itineraries_trip_id_fkey;
ALTER TABLE transportations DROP CONSTRAINT IF EXISTS transportations_trip_id_fkey;
ALTER TABLE checklists DROP CONSTRAINT IF EXISTS checklists_trip_id_fkey;
ALTER TABLE budget_categories DROP CONSTRAINT IF EXISTS budget_categories_trip_id_fkey;
ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_trip_id_fkey;
ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_budget_category_id_fkey;

-- 2. UBAH TIPE DATA USERS & TRIPS (LEVEL 1 - INDEPENDENT TABLES)
ALTER TABLE users ALTER COLUMN id DROP DEFAULT;
ALTER TABLE users ALTER COLUMN id TYPE uuid USING gen_random_uuid();
ALTER TABLE users ALTER COLUMN id SET DEFAULT gen_random_uuid();

ALTER TABLE trips ALTER COLUMN id DROP DEFAULT;
ALTER TABLE trips ALTER COLUMN id TYPE uuid USING gen_random_uuid();
ALTER TABLE trips ALTER COLUMN id SET DEFAULT gen_random_uuid();

-- 3. UBAH TIPE DATA TABEL TURUNAN (LEVEL 2)
-- trip_members
ALTER TABLE trip_members ALTER COLUMN id DROP DEFAULT;
ALTER TABLE trip_members ALTER COLUMN id TYPE uuid USING gen_random_uuid();
ALTER TABLE trip_members ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE trip_members ALTER COLUMN trip_id TYPE uuid USING gen_random_uuid();
ALTER TABLE trip_members ALTER COLUMN user_id TYPE uuid USING gen_random_uuid();

-- itineraries
ALTER TABLE itineraries ALTER COLUMN id DROP DEFAULT;
ALTER TABLE itineraries ALTER COLUMN id TYPE uuid USING gen_random_uuid();
ALTER TABLE itineraries ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE itineraries ALTER COLUMN trip_id TYPE uuid USING gen_random_uuid();

-- transportations
ALTER TABLE transportations ALTER COLUMN id DROP DEFAULT;
ALTER TABLE transportations ALTER COLUMN id TYPE uuid USING gen_random_uuid();
ALTER TABLE transportations ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE transportations ALTER COLUMN trip_id TYPE uuid USING gen_random_uuid();

-- checklists
ALTER TABLE checklists ALTER COLUMN id DROP DEFAULT;
ALTER TABLE checklists ALTER COLUMN id TYPE uuid USING gen_random_uuid();
ALTER TABLE checklists ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE checklists ALTER COLUMN trip_id TYPE uuid USING gen_random_uuid();

-- budget_categories
ALTER TABLE budget_categories ALTER COLUMN id DROP DEFAULT;
ALTER TABLE budget_categories ALTER COLUMN id TYPE uuid USING gen_random_uuid();
ALTER TABLE budget_categories ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE budget_categories ALTER COLUMN trip_id TYPE uuid USING gen_random_uuid();

-- 4. UBAH TIPE DATA TABEL EXPENSES (LEVEL 3)
ALTER TABLE expenses ALTER COLUMN id DROP DEFAULT;
ALTER TABLE expenses ALTER COLUMN id TYPE uuid USING gen_random_uuid();
ALTER TABLE expenses ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE expenses ALTER COLUMN trip_id TYPE uuid USING gen_random_uuid();
ALTER TABLE expenses ALTER COLUMN budget_category_id TYPE uuid USING gen_random_uuid();

-- 5. PASANG KEMBALI FOREIGN KEY CONSTRAINTS DENGAN ON DELETE CASCADE
ALTER TABLE trip_members 
  ADD CONSTRAINT trip_members_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  ADD CONSTRAINT trip_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE itineraries 
  ADD CONSTRAINT itineraries_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE;

ALTER TABLE transportations 
  ADD CONSTRAINT transportations_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE;

ALTER TABLE checklists 
  ADD CONSTRAINT checklists_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE;

ALTER TABLE budget_categories 
  ADD CONSTRAINT budget_categories_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE;

ALTER TABLE expenses 
  ADD CONSTRAINT expenses_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  ADD CONSTRAINT expenses_budget_category_id_fkey FOREIGN KEY (budget_category_id) REFERENCES budget_categories(id) ON DELETE CASCADE;

-- 6. BERSIHKAN SEQUENCE LAMA
DROP SEQUENCE IF EXISTS users_id_seq CASCADE;
DROP SEQUENCE IF EXISTS trips_id_seq CASCADE;
DROP SEQUENCE IF EXISTS trip_members_id_seq CASCADE;
DROP SEQUENCE IF EXISTS itineraries_id_seq CASCADE;
DROP SEQUENCE IF EXISTS transportations_id_seq CASCADE;
DROP SEQUENCE IF EXISTS checklists_id_seq CASCADE;
DROP SEQUENCE IF EXISTS budget_categories_id_seq CASCADE;
DROP SEQUENCE IF EXISTS expenses_id_seq CASCADE;

COMMIT;
