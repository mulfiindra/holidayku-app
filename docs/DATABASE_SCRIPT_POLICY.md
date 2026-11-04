# Database Script Management & Security Policy — Holidayku

Dokumen ini mendefinisikan standar keamanan, arsitektur skrip, dan tata kelola siklus hidup basis data PostgreSQL pada project **Holidayku** (`holidayku-app`).

---

## 1. Latar Belakang & Tujuan

Sebelum audit ini, basis data dibangun secara bertahap melalui 13 skrip migrasi terpisah (`apps/api/scripts/`), beberapa di antaranya berisi perintah destruktif (`ALTER TABLE ... USING gen_random_uuid()`, `DROP TABLE ... CASCADE`) dan fallback connection string lokal yang mengandung kredensial sensitif.

Tujuan dari kebijakan ini adalah:
1. **Repository Security:** Memastikan tidak ada kredensial database, password plaintext, atau connection string riil yang bocor ke repository Git.
2. **Development Safety:** Mencegah eksekusi skrip destruktif (`ALTER TABLE ... USING gen_random_uuid()`, `DROP TABLE ... CASCADE`, penimpaan password otomatis) secara tidak sengaja selama proses development.
3. **Database Bootstrap Guarantee:** Menyediakan mekanisme inisialisasi basis data yang bersih, cepat, idempotent, dan dapat direproduksi dari awal (fresh setup) untuk deployment baru maupun local development dari nol tanpa bergantung pada 13 skrip migrasi parsial historis.

---

## 2. Klasifikasi Skrip Database

Seluruh skrip basis data dalam repositori diklasifikasikan ke dalam 4 kategori:

### Kategori A: One-Time Schema Migrations (Diarsipkan)
Skrip yang hanya dijalankan satu kali pada masa migrasi historis untuk mengubah struktur tabel.
- **Daftar Skrip:**
  - `add-admin-tables.ts`: Menambahkan tabel `activity_logs` dan `app_settings`.
  - `add-avatar-column.ts`: Menambahkan kolom `avatar_url` pada tabel `users`.
  - `add-checklist-completions.ts`: Menambahkan tabel `checklist_completions`.
  - `add-member-access-columns.ts`: Menambahkan kolom izin akses anggota pada `trip_members`.
  - `add-trips-owner.sql`: Menambahkan kolom `owner_id` pada `trips`.
  - `add-user-block-columns.ts`: Menambahkan kolom blokir akun (`is_blocked`, dll).
  - `add-user-role.ts`: Menambahkan kolom `role` pada `users`.
  - `migrate-to-uuid.sql` / `migrate-to-uuid.ts`: Mengubah tipe ID dari integer menjadi UUID.
- **Tindakan:** Seluruh DDL telah dikonsolidasikan ke dalam `baseline-schema.sql`. File asli dipindahkan ke `database-scripts-backup/` dan di-untrack dari Git.

### Kategori B: One-Time Data Transformations & Backfills (Diarsipkan)
Skrip yang melakukan konversi data lama, pengisian relasi, atau sinkronisasi master data.
- **Daftar Skrip:**
  - `backfill-admin-trip-members.ts`: Memasukkan trip owner ke tabel `trip_members`.
  - `migrate-master-data.ts`: Memindahkan data transportasi dan kategori anggaran ke master tables.
  - `add-master-triggers.ts`: Trigger otomatisasi master data dengan fallback query.
- **Tindakan:** Logika DDL dan initial master data sudah terintegrasi ke dalam `baseline-schema.sql`. File asli dipindahkan ke `database-scripts-backup/` dan di-untrack dari Git.

### Kategori C: Seed Data (Aktif & Dikelola)
Skrip untuk mengisi data awal aplikasi.
- **Master Data Referensi:** `master_transportation_types` dan `master_budget_categories` dimasukkan secara otomatis dan idempotent via `baseline-schema.sql` (`ON CONFLICT (name) DO NOTHING`).
- **Initial Application Admin:** Dikelola melalui `apps/api/scripts/seed-app-admin.ts`.
  - **Prinsip Keamanan:**
    - Membaca kredensial **hanya** dari environment variables (`APP_ADMIN_NAME`, `APP_ADMIN_EMAIL`, `APP_ADMIN_PASSWORD`).
    - Bersifat idempotent: Jika akun dengan email admin sudah ada, skrip **tidak** akan menimpa password yang ada secara sembarangan.
    - Menolak privilege escalation jika email sudah terdaftar sebagai user biasa.
    - Password tidak pernah dicetak dalam log/stdout.
    - Wajib melalui validasi database target (`validateDatabaseTarget`).
- **Development/Test Seed:** `apps/api/src/seed.ts` telah diamankan untuk memerlukan `DATABASE_URL` eksplisit, validasi target, dan tidak menimpa password tanpa flag konfirmasi `ALLOW_ADMIN_PASSWORD_RESET=true`.

### Kategori D: Maintenance & Diagnostic Scripts
Skrip sementara untuk pengujian lokal, inspeksi, dan troubleshooting.
- **Tindakan:** Seluruh skrip debug (`scratch/`, `*.dump`, `*.bak`) diabaikan oleh Git melalui `.gitignore` dan di-untrack dari repository.

---

## 3. Arsitektur Baseline Skema Baru & Keputusan Desain

Sebagai pengganti 13 skrip migrasi parsial, Holidayku kini menggunakan single source of truth:

| Komponen | File | Deskripsi |
| :--- | :--- | :--- |
| **Target Validator** | `apps/api/scripts/db-target-validator.ts` | Helper validasi ketat koneksi PostgreSQL: protokol, nama database, proteksi host non-local, dan proteksi lingkungan production. |
| **Baseline DDL** | `apps/api/scripts/baseline-schema.sql` | Mendefinisikan 13 tabel PostgreSQL, enum types (`trip_type_enum`, `trip_member_role_enum`), check constraints resmi (`ck_trips_date_range`, `ck_budget_categories_nonnegative`, `ck_expenses_nonnegative`), foreign key constraints, composite indexes optimal, dan idempotent default master data seeding. |
| **Safe Runner** | `apps/api/scripts/init-db.ts` | Skrip runner Bun yang memvalidasi target, mendeteksi database lama untuk mencegah miskonfigurasi, mengeksekusi DDL di dalam transaksi SQL, dan menjamin rollback pada kegagalan. |
| **Admin Seed** | `apps/api/scripts/seed-app-admin.ts` | Skrip provisioning akun Application Admin dengan validasi ketat, proteksi password, dan proteksi remote/production. |

### Keputusan Arsitektur Baseline Skema:
1. **Standar Fresh Database (Bukan Migrasi Database Lama):**
   - `baseline-schema.sql` adalah definisi resmi untuk instalasi basis data dari awal (fresh install). Perintah `CREATE TABLE IF NOT EXISTS` dipertahankan untuk keamanan, namun runner `init-db.ts` memblokir eksekusi jika database sudah memiliki tabel untuk mencegah asumsi keliru bahwa DDL akan mengubah struktur tabel lama.
2. **Independensi Nama Internal Constraint & Index:**
   - Baseline menggunakan penamaan constraint dan indeks standar PostgreSQL yang bersih (misal `master_budget_categories_pkey`). Penamaan historis pada database aktif yang memuat suffix temporer migrasi (seperti `_new_pkey`, `_new_name_key`) tidak perlu direplikasi ke baseline fresh database.
3. **Peniadaan Trigger Transisi Historis:**
   - Trigger transisi masa lalu (`trg_budget_categories_master_fk` dan `trg_transportations_master_fk`) sengaja **tidak dimasukkan** ke dalam baseline. Backend API modern Holidayku selalu memvalidasi dan mengirimkan `master_budget_category_id` dan `master_transportation_type_id` secara eksplisit, dan relasi telah diamankan oleh constraint foreign key `NOT NULL REFERENCES ... ON DELETE RESTRICT`.
4. **Pembersihan Indeks Redundan (Index Optimization):**
   - `idx_trips_trip_code` dihilangkan karena kolom `trip_code` telah memiliki unique constraint `trips_trip_code_key` yang secara otomatis membuat B-tree index ekuivalen.
   - `idx_trip_members_trip_id` dihilangkan karena query yang memfilter `trip_id` sudah dilayani secara optimal oleh leftmost-prefix pada unique composite index `uq_trip_members_trip_user (trip_id, user_id)`.
   - Indeks boolean `is_active` pada tabel referensi master kecil (`master_budget_categories`, `master_transportation_types` yang hanya berisi ~10 baris) dihilangkan karena PostgreSQL query planner selalu memilih sequential scan yang jauh lebih cepat daripada index traversal untuk tabel sekecil ini.
5. **Definisi Panjang Karakter Kolom (`VARCHAR(255)`):**
   - Definisi `VARCHAR(255)` yang lebih longgar pada baseline (seperti pada `activity`, `trip_name`, `users.name`, `provider`) adalah keputusan sengaja untuk memberikan fleksibilitas input data pada instalasi baru tanpa risiko pemotongan string.
6. **Master Reference Data Murni Standar:**
   - Baseline hanya memuat 8 master tipe transportasi dan 6 master kategori anggaran resmi bawaan sistem. Data pengujian lokal / runtime testing (seperti 'Roket', 'ojeg pangkalan', 'Hiburan', 'Minuman') dikeluarkan dari baseline.

---

## 4. Standar Keamanan & Panduan Pengembang

Setiap pengembang yang berkontribusi pada repositori wajib mematuhi ketentuan berikut:

1. **Dilarang Menyimpan Kredensial Riil:**
   - Dilarang keras menuliskan password, secret key, atau connection string riil dalam kode sumber, komentar, maupun test runner.
   - Konfigurasi koneksi **wajib** diambil dari `process.env.DATABASE_URL`.
2. **Fail Fast & Database Target Validation:**
   - Setiap skrip database **wajib** memvalidasi target melalui `validateDatabaseTarget`:
     - Protocol wajib `postgres:` atau `postgresql:`.
     - Nama database wajib tersedia (tidak boleh kosong atau `/`).
     - Host non-local wajib konfirmasi: `CONFIRM_REMOTE_DB=YES`.
     - Environment production wajib konfirmasi:
       - Inisialisasi DB: `CONFIRM_PRODUCTION_INIT=YES_I_AM_SURE`.
       - Seeding: `ALLOW_PRODUCTION_SEED=true`.
3. **Log Sanitization:**
   - Log console dilarang menampilkan connection string lengkap yang mengandung username dan password. Gunakan masking (contoh: `postgres://user:***@host:5432/dbname`).
4. **Proteksi Fresh Database:**
   - `init-db.ts` memverifikasi apakah database sudah memiliki tabel. Jika sudah ada tabel, eksekusi ditolak secara default untuk mencegah false assumption bahwa `IF NOT EXISTS` melakukan migrasi schema. Untuk memaksa eksekusi, diperlukan `ALLOW_EXISTING_DB_INIT=true`.
5. **Idempotensi & Transaksional:**
   - Setiap operasi DDL baseline wajib dijalankan dalam satu blok transaksi atomik (`BEGIN ... COMMIT`) dengan jaminan `ROLLBACK` pada kegagalan.
6. **Pencegahan Perintah Destruktif:**
   - Dilarang membuat skrip migrasi yang menggunakan `DROP TABLE ... CASCADE` atau `TRUNCATE` kecuali pada database pengujian terisolasi.

---

## 5. Prosedur Inisialisasi Database Baru (Fresh Setup)

Untuk menyiapkan database Holidayku dari kondisi kosong:

```bash
# 1. Pindah ke direktori API
cd apps/api

# 2. Pastikan file .env telah dikonfigurasi dengan DATABASE_URL yang valid
# Contoh isi apps/api/.env:
# DATABASE_URL=postgres://postgres:mypassword@localhost:5432/db_holidayku

# 3. Jalankan inisialisasi skema baseline
bun run db:init

# 4. Inisialisasi akun Super Admin
APP_ADMIN_NAME="Super Admin" \
APP_ADMIN_EMAIL="admin@holidayku.dev" \
APP_ADMIN_PASSWORD="YourSecurePassword123" \
bun run db:seed
```

### Prosedur Inisialisasi pada Host Remote / Cloud:
```bash
CONFIRM_REMOTE_DB=YES bun run db:init
```

### Prosedur Inisialisasi pada Production:
```bash
CONFIRM_REMOTE_DB=YES CONFIRM_PRODUCTION_INIT=YES_I_AM_SURE bun run db:init
ALLOW_PRODUCTION_SEED=true bun run db:seed
```

---

## 6. Arsip Skrip Historis

Seluruh skrip migrasi historis telah dibersihkan dari kredensial dan disimpan di direktori:
`database-scripts-backup/`

Direktori tersebut dilengkapi dengan `ARCHIVE_MANIFEST.md` yang mencatat urutan eksekusi historis, delta perubahan, dan alasan pengarsipan. Direktori ini diabaikan oleh Git dan tidak dipublikasikan ke remote repository.
