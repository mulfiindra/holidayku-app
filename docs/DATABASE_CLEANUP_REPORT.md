# Laporan Audit & Cleanup Database Migration, Seed, and Maintenance Scripts
**Holidayku Application (`mulfiindra/holidayku-app`)**  
*Tanggal: 4 November 2026*  
*Status: Selesai (Verified & Secure)*

---

## 1. Executive Summary

Audit dan cleanup komprehensif telah berhasil dilakukan terhadap seluruh skrip database pada repositori **Holidayku** (`holidayku-app`), mencakup skrip migrasi, seeding, database maintenance, test runners, dan utility scripts.

### Tujuan Utama:
1. **Repository Security:** Memastikan 100% bebas dari kredensial database, password sensitif, dan connection string riil yang berpotensi bocor ke GitHub.
2. **Development Safety:** Mencegah eksekusi skrip destruktif (`ALTER TABLE ... USING gen_random_uuid()`, `DROP TABLE ... CASCADE`, penimpaan password otomatis) secara tidak sengaja selama proses development.
3. **Database Bootstrap Guarantee:** Menyediakan arsitektur baseline skema yang bersih, terpadu, idempotent, dan terdokumentasi penuh untuk deployment baru maupun local development dari nol tanpa bergantung pada 13 skrip migrasi parsial historis.

### Hasil Akhir:
- **0 Hardcoded Credentials:** Seluruh connection string dan password riil telah dieliminasi dari seluruh file yang terdeteksi di git tracking (`git grep "pgsqlmulfi"` = 0 match).
- **13 Skrip Historis Diarsipkan:** Dipindahkan ke direktori aman terisolasi (`database-scripts-backup/`), disanitasi, dilengkapi `ARCHIVE_MANIFEST.md`, dan diabaikan oleh Git via `.gitignore`.
- **Baseline Skema Terpadu:** Dibuat `apps/api/scripts/baseline-schema.sql` (DDL lengkap mencakup 13 tabel PostgreSQL, enums, triggers, dan initial reference data) serta runner transaksional `apps/api/scripts/init-db.ts`.
- **Penguatan Akun Admin & Seeding:** `seed-app-admin.ts` dan `src/seed.ts` diamankan dengan validasi fail-fast, sanitasi log database target, dan proteksi non-destruktif terhadap password akun yang telah ada.
- **Verifikasi Runtime & Tests:** 109/109 backend tests lulus 100%, TypeScript checks bebas error, dan repositori sepenuhnya stabil.

---

## 2. Inventory & Klasifikasi Seluruh Script Database

| File Asli | Kategori | Status | Alasan & Keterangan |
| :--- | :--- | :--- | :--- |
| `apps/api/scripts/baseline-schema.sql` | **Baseline DDL** | **BARU (Dipertahankan)** | Single source of truth idempotent DDL untuk 13 tabel, enums, constraints, dan master reference data. |
| `apps/api/scripts/init-db.ts` | **Runner DDL** | **BARU (Dipertahankan)** | Runner transaksional aman yang memvalidasi `DATABASE_URL`, mengeksekusi baseline schema, dan menyensor output log. |
| `apps/api/scripts/seed-app-admin.ts` | **C (Seed Admin)** | **DIPERTAHANKAN (Diamankan)** | Provisioning akun Application Admin dari environment variable, proteksi privilege escalation, masking log, tanpa fallback kredensial riil. |
| `apps/api/src/seed.ts` | **C (Seed Dev)** | **DIPERTAHANKAN (Diamankan)** | Diperbaiki agar fail-fast bila `DATABASE_URL` tidak ada, tidak mencetak password di log, dan tidak menimpa password yang sudah ada tanpa `ALLOW_ADMIN_PASSWORD_RESET=true`. |
| `apps/api/scripts/add-admin-tables.ts` | **A (One-Time DDL)** | **DIARSIPKAN** | Menambahkan `activity_logs` & `app_settings`. DDL sudah dimasukkan ke baseline. Kredensial disanitasi di arsip. |
| `apps/api/scripts/add-avatar-column.ts` | **A (One-Time DDL)** | **DIARSIPKAN** | Menambahkan kolom `avatar_url` pada `users`. DDL sudah dimasukkan ke baseline. |
| `apps/api/scripts/add-checklist-completions.ts` | **A (One-Time DDL)** | **DIARSIPKAN** | Membuat tabel `checklist_completions`. DDL sudah dimasukkan ke baseline. |
| `apps/api/scripts/add-master-triggers.ts` | **B (Data Trigger)** | **DIARSIPKAN** | Trigger sinkronisasi master data. Mengandung fallback clause yang tidak aman. DDL sudah disatukan ke baseline. |
| `apps/api/scripts/add-member-access-columns.ts` | **A (One-Time DDL)** | **DIARSIPKAN** | Menambahkan 4 kolom izin pada `trip_members`. DDL sudah dimasukkan ke baseline. |
| `apps/api/scripts/add-trips-owner.sql` | **A (One-Time DDL)** | **DIARSIPKAN** | Menambahkan kolom `owner_id` pada `trips`. DDL sudah dimasukkan ke baseline. |
| `apps/api/scripts/add-user-block-columns.ts` | **A (One-Time DDL)** | **DIARSIPKAN** | Menambahkan kolom blokir akun (`is_blocked`, dll). DDL sudah dimasukkan ke baseline. |
| `apps/api/scripts/add-user-role.ts` | **A (One-Time DDL)** | **DIARSIPKAN** | Membuat enum `user_role` & kolom `role`. DDL sudah dimasukkan ke baseline. |
| `apps/api/scripts/backfill-admin-trip-members.ts` | **B (Data Backfill)** | **DIARSIPKAN** | Mengisi admin sebagai partisipan trip lama. Logika sudah terintegrasi pada aplikasi aktif. |
| `apps/api/scripts/migrate-master-data.ts` | **B (Destructive Data)** | **DIARSIPKAN** | Menghapus dan membuat ulang kolom master data (`DROP TABLE ... CASCADE`). Sangat berbahaya jika dijalankan di development. |
| `apps/api/scripts/migrate-to-uuid.sql` | **A (Destructive DDL)** | **DIARSIPKAN** | Mengubah tipe ID menjadi UUID dengan `USING gen_random_uuid()`. Menghancurkan integritas relasi bila re-run. |
| `apps/api/scripts/migrate-to-uuid.ts` | **A (Destructive Runner)** | **DIARSIPKAN** | Runner untuk `migrate-to-uuid.sql`. |
| `apps/api/scripts/seed-admin.sql` | **C (Raw SQL Seed)** | **DIARSIPKAN** | Mengandung hash password statis hardcoded. Digantikan sepenuhnya oleh `seed-app-admin.ts`. |
| `scratch/*.ts` (12 files) | **D (Debug Utility)** | **DI-UNTRACK DARI GIT** | Skrip diagnostik dan verifikasi ad-hoc. Disanitasi kredensialnya dan dikeluarkan dari indeks pelacakan Git. |

---

## 3. Temuan Risiko & Perbaikan yang Diterapkan

### 1. Kebocoran Kredensial Riil (High Severity)
- **Temuan:** 10 skrip di `apps/api/scripts/`, `apps/api/src/seed.ts`, 6 file tes di `apps/api/test/`, dan 6 skrip di `scratch/` menggunakan fallback string: `"postgres://postgres:pgsqlmulfi@localhost:5432/db_holidayku"`.
- **Perbaikan:**
  - Seluruh fallback string lokal riil dihapus.
  - Implementasi validasi **fail-fast**: Jika `DATABASE_URL` tidak didefinisikan, skrip dan test runner langsung berhenti dengan error eksplisit.
  - Test runner di `apps/api/test/` menggunakan environment variable `process.env.DATABASE_URL` yang dibaca otomatis oleh runtime Bun dari `.env`.
  - Pengecekan akhir via `git grep "pgsqlmulfi"` menghasilkan **0 match**.

### 2. Bahaya Eksekusi Skrip Destruktif (High Severity)
- **Temuan:**
  - `migrate-to-uuid.sql` menggunakan klausa `ALTER TABLE ... USING gen_random_uuid()` yang akan mereset ID seluruh baris data dan memutus relasi foreign key bila dijalankan di database yang sudah terisi.
  - `migrate-master-data.ts` memiliki perintah `DROP TABLE IF EXISTS ... CASCADE`.
- **Perbaikan:**
  - Seluruh skrip migrasi parsial dan destruktif telah dikeluarkan dari direktori kerja `apps/api/scripts/` dan dipindahkan ke arsip `database-scripts-backup/` (diabaikan oleh Git).
  - Skrip baru `baseline-schema.sql` 100% idempotent (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `ON CONFLICT DO NOTHING`) dan aman dijalankan berulang kali.

### 3. Penimpaan Password Admin Secara Otomatis (Medium Severity)
- **Temuan:** `apps/api/src/seed.ts` secara otomatis melakukan `UPDATE users SET password = ...` pada setiap kali eksekusi jika email ditemukan, tanpa meminta konfirmasi.
- **Perbaikan:**
  - `seed-app-admin.ts` dan `src/seed.ts` kini memverifikasi apakah akun sudah ada. Jika sudah ada, password **tidak diubah** kecuali diberikan flag konfirmasi eksplisit (`ALLOW_ADMIN_PASSWORD_RESET=true`).
  - Output log disanitasi: Password plaintext tidak pernah dicetak ke terminal atau log file.

### 4. Privilege Escalation Guard (Medium Severity)
- **Temuan:** Skrip seed berpotensi mengubah akun user reguler menjadi admin jika email bertabrakan.
- **Perbaikan:** `seed-app-admin.ts` mengecek apakah email terdaftar sebagai user biasa. Jika ya, skrip menolak eskalasi hak akses secara otomatis dan menghentikan proses dengan pesan keamanan.

---

## 4. Baseline Schema & Inisialisasi Baru

### Arsitektur Baseline Skema
File `apps/api/scripts/baseline-schema.sql` menggabungkan struktur final PostgreSQL ke dalam satu DDL yang bersih, konsisten, dan transaksional.

### 13 Tabel PostgreSQL yang Dicakup:
1. `users` (UUID PK, role enum `user`/`app_admin`, password hash, status `is_blocked`, `blocked_at`, `blocked_by`).
2. `trips` (UUID PK, user relation `user_id`, unik `trip_code`, dates, visibility `is_public`).
3. `trip_members` (UUID PK, relasi trip & user/guest, individual permissions: `can_edit_itinerary`, `can_edit_budget`, `can_edit_checklist`, `can_invite_members`).
4. `itineraries` (UUID PK, relasi trip, day, time, activity description, location, order index).
5. `master_transportation_types` (SERIAL PK, code, name, icon, is_active flag).
6. `transportations` (UUID PK, relasi trip & master transportation, departure/arrival details, booking code).
7. `master_budget_categories` (SERIAL PK, code, name, icon, is_active flag).
8. `budget_categories` (UUID PK, relasi trip & master budget, allocated amount).
9. `expenses` (UUID PK, relasi trip, budget category, member creator, actual amount, receipt, notes).
10. `checklists` (UUID PK, relasi trip, category, item name, is_shared flag).
11. `checklist_completions` (UUID PK, relasi checklist item & user/member, completion tracking per individu).
12. `activity_logs` (UUID PK, actor relation, action type, entity, payload metadata, IP address, user agent).
13. `app_settings` (VARCHAR PK, key-value setting store, description, last updated timestamp).

### Cara Kerja Runner `init-db.ts`:
1. Memvalidasi keberadaan `process.env.DATABASE_URL`.
2. Menyensor kredensial pada display log (misal: `postgres://postgres:***@localhost:5432/db_holidayku`).
3. Membuka koneksi pool terisolasi (`max: 1`).
4. Membaca `baseline-schema.sql` dan mengeksekusinya di dalam transaksi SQL atomik (`BEGIN ... COMMIT`).
5. Memverifikasi keberadaan seluruh 13 tabel PostgreSQL dan melaporkan ringkasan status inisialisasi.

---

## 5. Seed Data Architecture

Sistem membedakan secara tegas tiga jenis seed data:

1. **Master Reference Data (Produksi & Standar):**
   - Kategori master transportasi (`pesawat`, `kereta`, `bus`, `kapal`, `mobil`, dll).
   - Kategori master budget (`akomodasi`, `konsumsi`, `transportasi`, `tiket_wisata`, `belanja`, `darurat`, dll).
   - Dikelola langsung di dalam `baseline-schema.sql` menggunakan klausa idempotent `ON CONFLICT (code) DO NOTHING`.
2. **Initial Application Admin (Produksi & Staging):**
   - Dikelola melalui `apps/api/scripts/seed-app-admin.ts`.
   - Mengambil konfigurasi dari:
     - `APP_ADMIN_NAME`
     - `APP_ADMIN_EMAIL`
     - `APP_ADMIN_PASSWORD` (min. 8 karakter)
   - Aman dari penimpaan password dan tidak mencetak plaintext password.
3. **Development / Test Seed:**
   - Dikelola melalui `apps/api/src/seed.ts`.
   - Membutuhkan `DATABASE_URL` eksplisit dan tidak menimpa akun tanpa izin eksplisit.

---

## 6. Panduan Pengembang & Workflow Masa Depan

### Aturan Wajib (Do's & Don'ts):
- ✅ **DO:** Selalu simpan kredensial dalam `.env` lokal yang terdaftar di `.gitignore`.
- ✅ **DO:** Buat perubahan skema bersifat idempotent (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`).
- ✅ **DO:** Gunakan transaksi (`BEGIN ... COMMIT`) untuk setiap script perubahan database.
- ❌ **DON'T:** Dilarang keras menuliskan username, password, atau port database lokal langsung di dalam file TypeScript, SQL, atau Markdown publik.
- ❌ **DON'T:** Dilarang menggunakan perintah `DROP TABLE` atau `TRUNCATE` pada skrip rutin development.
- ❌ **DON'T:** Dilarang melakukan bulk update atau alter table tanpa klausa `WHERE` atau validasi ketergantungan relasi foreign key.

### Prosedur Setup Database Baru:
```bash
cd apps/api
bun run db:init
APP_ADMIN_NAME="Super Admin" APP_ADMIN_EMAIL="admin@holidayku.dev" APP_ADMIN_PASSWORD="StrongPassword123" bun run db:seed
```

---

## 7. Verifikasi & Testing

1. **Backend Tests (Bun Test):**
   - Command: `bun test --cwd apps/api`
   - Hasil: **109 pass, 0 fail, 487 expect() calls** di 6 test suites (`admin-role`, `budget-per-member`, `checklist-individual-completion`, `master-data-integration`, `trips`, `user-block`).
2. **Backend TypeScript Typecheck:**
   - Command: `node apps/web/node_modules/typescript/bin/tsc --noEmit -p apps/api/tsconfig.json`
   - Hasil: **0 errors**.
3. **Frontend TypeScript Typecheck:**
   - Command: `node apps/web/node_modules/typescript/bin/tsc --noEmit -p apps/web/tsconfig.json`
   - Hasil: **0 errors**.
4. **Git Credential Leak Audit:**
   - Command: `git grep "pgsqlmulfi"`
   - Hasil: **0 match across entire tracked repository**.

---

## 8. Ringkasan Perubahan File

| Aksi | Path File |
| :--- | :--- |
| **Dibuat (Baru)** | `apps/api/scripts/baseline-schema.sql` |
| **Dibuat (Baru)** | `apps/api/scripts/init-db.ts` |
| **Dibuat (Baru)** | `docs/DATABASE_SCRIPT_POLICY.md` |
| **Dibuat (Baru)** | `docs/DATABASE_CLEANUP_REPORT.md` |
| **Dibuat (Arsip)** | `database-scripts-backup/*` (13 files + `ARCHIVE_MANIFEST.md`, di-ignore Git) |
| **Dimodifikasi** | `apps/api/scripts/seed-app-admin.ts` (Sanitasi kredensial, env var enforcement) |
| **Dimodifikasi** | `apps/api/src/seed.ts` (Sanitasi kredensial, env var enforcement, password protect) |
| **Dimodifikasi** | `apps/api/package.json` (Menambahkan `db:init` & `db:seed`) |
| **Dimodifikasi** | `README.md` (Update arsitektur skrip & panduan setup database) |
| **Dimodifikasi** | `.gitignore` (Root) & `apps/api/.gitignore` (Proteksi folder backup, dump, scratch) |
| **Dimodifikasi** | `apps/api/test/*.test.ts` (6 files: Menghapus fallback kredensial riil) |
| **Dihapus (Aktif)** | 13 skrip historis di `apps/api/scripts/` (dipindahkan ke arsip lokal) |
| **Di-untrack Git** | Direktori `scratch/` (12 debug scripts dikeluarkan dari cache git) |

---

## 9. Proteksi Gitignore & File Cadangan

Aturan proteksi berikut telah ditambahkan pada `.gitignore` root dan `apps/api/.gitignore`:
```gitignore
# Local database backups & archives
/database-backup/
/database-scripts-backup/

# Local database dumps
*.dump
*.bak
*.sql.gz

# Local maintenance artifacts
/database-local/

# Local scratch and debug scripts
scratch/
```

Dengan konfigurasi ini:
- Folder arsip `database-scripts-backup/` tidak akan pernah terdorong ke GitHub.
- File dump database lokal (`*.dump`, `*.bak`, `*.sql.gz`) secara otomatis diabaikan.
- Skrip uji coba lokal di `scratch/` tidak terlacak oleh sistem version control.

---

## 10. Rekomendasi Jangka Panjang

1. **Adopsi Migration Tool Formal (Drizzle ORM / Prisma / Flyway):**
   - Saat kompleksitas fitur terus berkembang di masa depan, pertimbangkan untuk mengadopsi migration runner resmi seperti Drizzle Migrations atau Flyway.
   - Hal ini memungkinkan tracking migrasi berbasis tabel `_migrations` di database dengan rollback plan yang terstruktur.
2. **Pre-commit Hook untuk Mendeteksi Rahasia (Secret Scanner):**
   - Pasang tool seperti `git-secrets` atau pre-commit hook berbasis script sederhana untuk mencegah commit yang mengandung pola connection string database atau token API.
3. **CI/CD Database Testing Pipeline:**
   - Siapkan container PostgreSQL terisolasi (misalnya melalui GitHub Actions Services) yang menjalankan `bun run db:init` dan `bun test` pada setiap Pull Request untuk memastikan integritas skema selalu terverifikasi secara otomatis.

