# Holidayku Backend API 🚀

Backend API server untuk aplikasi **Holidayku**, dibangun menggunakan [Elysia.js](https://elysiajs.com/) dan runtime [Bun](https://bun.sh/) dengan basis data [PostgreSQL](https://www.postgresql.org/).

Direktori ini mencakup seluruh implementasi server backend, skema validasi (*TypeBox*), logika bisnis modul, koneksi basis data transaksional, serta pengujian otomatis (*unit & integration tests*).

---

## 📑 Daftar Isi
1. [🛠️ Persiapan Lingkungan & Instalasi](#%EF%B8%8F-persiapan-lingkungan--instalasi)
2. [🏃 Menjalankan Server & Pengujian](#-menjalankan-server--pengujian)
3. [📂 Struktur Direktori](#-struktur-direktori)
4. [🌐 Arsitektur & Konvensi Umum](#1-arsitektur--konvensi-umum)
5. [🔐 Autentikasi & Hak Akses (RBAC)](#2-autentikasi--hak-akses-authorization)
6. [📖 Dokumentasi Endpoint Lengkap](#3-daftar-endpoint-lengkap)
   - [System & Diagnostics](#31-system--diagnostics)
   - [Autentikasi (/auth)](#32-autentikasi-auth)
   - [Profil Pengguna (/users)](#33-profil-pengguna--avatar-users)
   - [Manajemen Perjalanan (/trips)](#34-manajemen-perjalanan--trips-trips)
   - [Anggota Rombongan (/trips/:id/members)](#35-anggota-rombongan-tripsidmembers)
   - [Agenda Aktivitas (/trips/:id/itineraries)](#36-agenda--jadwal-aktivitas-tripsiditineraries)
   - [Transportasi (/trips/:id/transportations)](#37-transportasi-perjalanan-tripsidtransportations)
   - [Anggaran & Budget (/trips/:id/budget-categories)](#38-anggaran--pos-kategori-biaya-tripsidbudget-categories)
   - [Pengeluaran (/trips/:id/expenses)](#39-pencatatan-pengeluaran-riil-tripsidexpenses)
   - [Checklist Barang Bawaan (/trips/:id/checklists)](#310-checklist-barang-bawaan-master-tripsidchecklists)
   - [Portal Akses Tamu (/member)](#311-portal-perjalanan-anggota--member-portal-member)
   - [Master Data Global (/master)](#312-master-data-global-master)
   - [Super Admin Platform (/admin)](#313-panel-super-admin-global-admin)
   - [Geocoding Proxy (/api/locations)](#314-geocoding--pencarian-lokasi-apilocations)
7. [💡 Contoh Pemanggilan API (cURL & TypeScript)](#4-contoh-penggunaan-code-snippets)
8. [📊 Ringkasan Matriks Endpoint API](#5-ringkasan-matriks-endpoint-api)

---

## 🛠️ Persiapan Lingkungan & Instalasi

### 1. Prasyarat Sistem
- **Runtime:** [Bun](https://bun.sh/) (v1.0.0 atau lebih tinggi)
- **Basis Data:** [PostgreSQL](https://www.postgresql.org/) (v14 atau lebih tinggi)

### 2. Variabel Lingkungan (`.env`)
Salin file konfigurasi lingkungan atau buat file `.env` di dalam direktori `apps/api`:

```env
PORT=3001
DATABASE_URL=postgres://postgres:yourpassword@localhost:5432/db_holidayku
UPLOAD_DIR=./uploads
APP_ADMIN_NAME="Super Admin"
APP_ADMIN_EMAIL="admin@holidayku.dev"
APP_ADMIN_PASSWORD="YourSecurePassword123"
```

| Variabel | Tipe | Default / Rekomendasi | Deskripsi |
| :--- | :---: | :--- | :--- |
| `PORT` | Number | `3001` | Port HTTP server backend Elysia |
| `DATABASE_URL` | String | `postgres://.../db_holidayku` | Connection string PostgreSQL transaksional |
| `UPLOAD_DIR` | String | `./uploads` | Lokasi penyimpanan avatar profil pengguna di disk |
| `APP_ADMIN_NAME` | String | `Super Admin` | Nama default Super Admin saat seeding |
| `APP_ADMIN_EMAIL` | String | `admin@holidayku.dev` | Email kredensial Super Admin |
| `APP_ADMIN_PASSWORD` | String | `YourSecurePassword123` | Password awal Super Admin |

### 3. Inisialisasi Database & Seeding
Sebelum menjalankan backend pertama kali, lakukan inisialisasi skema tabel dan seed akun administrator:

```bash
# 1. Menjalankan DDL script (pembuatan tabel, relasi, constraint & index)
bun run db:init

# 2. Seeding akun Super Admin (Global Platform Administrator)
bun run db:seed
```

---

## 🏃 Menjalankan Server & Pengujian

### Menjalankan Server
```bash
# Mode development dengan hot reload aktif
bun run dev

# Menjalankan server langsung (production mode)
bun run src/index.ts
```

Server akan aktif pada `http://localhost:3001`.

### Menjalankan Pengujian Otomatis (Tests)
Semua unit test dan integration test pada modul backend dijalankan menggunakan Bun Test runner:

```bash
# Jalankan seluruh test suite backend
bun test

# Jalankan pengujian pada file pengujian tertentu
bun test test/trips.test.ts
bun test test/user-block.test.ts
```

---

## 📂 Struktur Direktori

```text
apps/api/
├── package.json               # Konfigurasi dependensi Bun & script
├── tsconfig.json              # Konfigurasi TypeScript backend
├── README.md                  # Dokumentasi terpadu panduan & spesifikasi API
├── scripts/
│   ├── init-db.ts             # Script inisialisasi DDL skema database PostgreSQL
│   └── seed-app-admin.ts      # Script seeding akun awal Super Admin
├── src/
│   ├── index.ts               # Entry point Elysia server & registrasi rute
│   ├── config/
│   │   └── index.ts           # Loader variabel environment
│   ├── shared/
│   │   ├── auth.ts            # Helper otorisasi (requireAppAdmin, getSession, getMemberSession)
│   │   ├── db.ts              # Koneksi PostgreSQL pool transaksional
│   │   └── types.ts           # Definisi tipe TypeScript global
│   └── modules/               # Modul endpoint berbasis domain fitur
│       ├── admin/             # Audit, user management & master data super admin
│       ├── auth/              # Registrasi, login, logout pengguna
│       ├── budgets/           # Kategori anggaran dan kalkulasi budget trip
│       ├── checklists/        # Checklist barang bawaan bersama
│       ├── expenses/          # Pencatatan pengeluaran riil
│       ├── itineraries/       # Agenda dan jadwal aktivitas harian
│       ├── master-data/       # Data master umum transportasi & kategori
│       ├── member-portal/     # Portal akses peserta dengan token anggota
│       ├── members/           # Pengelolaan peserta perjalanan
│       ├── system/            # Health check dan diagnostik koneksi database
│       ├── transportations/   # Data tiket & armada transportasi
│       ├── trips/             # Pengelolaan perjalanan & ringkasan statistik
│       └── users/             # Profil pengguna, avatar, dan ganti password
└── test/                      # Test suites otomatis (unit & integration)
```

---

## 1. Arsitektur & Konvensi Umum

### 1.1 Base URL & Environment

| Environment | Host Backend (ElysiaJS / Bun) | Web BFF Proxy (Next.js) |
| :--- | :--- | :--- |
| **Development** | `http://localhost:3001` | `http://localhost:3000/api` |
| **Production** | Mengikuti konfigurasi `PORT` & `.env` | Domain aplikasi produksi |

> **Catatan Arsitektur:**
> - Frontend Next.js berkomunikasi langsung dengan backend API port `3001` atau melalui rute proxy BFF di `/api/*` untuk penanganan cookie yang aman (*HTTP-only*).
> - Seluruh request body dan response menggunakan format `application/json`, kecuali upload avatar yang menggunakan `multipart/form-data`.

### 1.2 Format Standar Response

Semua endpoint menghasilkan format response JSON yang konsisten:

#### **Response Berhasil (Success):**
```json
{
  "status": "success",
  "data": { ... },
  "message": "Operasi berhasil dilakukan" // Opsional pada beberapa operasi
}
```

#### **Response Berhasil dengan Pagination:**
```json
{
  "status": "success",
  "data": [ ... ],
  "pagination": {
    "total": 120,
    "page": 1,
    "limit": 20,
    "totalPages": 6
  }
}
```

#### **Response Gagal (Error):**
```json
{
  "status": "error",
  "message": "Deskripsi pesan kesalahan spesifik"
}
```

### 1.3 Kode Status HTTP (HTTP Status Codes)

| Kode | Keterangan |
| :---: | :--- |
| `200 OK` | Permintaan berhasil diproses. |
| `201 Created` | Data / entitas baru berhasil dibuat. |
| `400 Bad Request` | Validasi input gagal, format JSON tidak valid, atau parameter wajib tidak ada. |
| `401 Unauthorized` | Token tidak disertakan, token kedaluwarsa, atau pengguna telah diblokir. |
| `403 Forbidden` | Kredensial valid tetapi tidak memiliki hak akses yang mencukupi (misal: bukan Admin). |
| `404 Not Found` | Data atau entitas yang diminta tidak ditemukan di basis data. |
| `409 Conflict` | Terjadi konflik integritas (misal: email sudah terdaftar, data master duplikat). |
| `500 Internal Error` | Kesalahan tidak terduga pada server backend atau kegagalan query database. |

---

## 2. Autentikasi & Hak Akses (Authorization)

Holidayku menggunakan **Token-based In-Memory Session** yang disimpan di server dengan ID kriptografis (32 bytes hex) dan divalidasi ke basis data PostgreSQL.

### 2.1 Mekanisme Header Autentikasi

1. **User Token (Akun Pengguna Terdaftar):**
   ```http
   Authorization: Bearer <session_token>
   ```
   *Atau via cookie otomatis:* `session_token=<session_token>`

2. **Member Access Token (Akses Tamu / Anggota Rombongan):**
   ```http
   X-Member-Token: <member_token>
   ```
   *Atau via cookie otomatis:* `member_token=<member_token>`

### 2.2 Klasifikasi Peran & Otorisasi

| Tingkat Akses | Deskripsi |
| :--- | :--- |
| **Public** | Dapat diakses bebas tanpa login / tanpa token (misal: Health Check, Register, Login, Master Data umum). |
| **Authenticated User (`user`)** | Pengguna terdaftar. Dapat membuat trip baru, mengedit profil sendiri, dan mengelola trip miliknya. |
| **Trip Owner / Admin** | Pembuat perjalanan (*Trip Creator*) atau anggota yang diberi role `admin` dalam trip tersebut. Memiliki hak penuh atas konfigurasi trip, anggota, anggaran, transportasi, dan itinerary. |
| **Trip Member (Portal)** | Peserta perjalanan yang masuk via Access Code unik (`member_code`). Memiliki akses *read-only* ke rencana bersama dan hak *read-write* atas checklist serta pengeluaran pribadinya sendiri. |
| **Super Admin (`app_admin`)** | Administrator Aplikasi Global. Memiliki akses menyeluruh ke `/admin/*` untuk audit, data master global, blokir pengguna, dan log sistem. |

### 2.3 Proteksi Akun Terblokir (Block Check)
Sistem memiliki cache *in-memory* `blockedUserIds` dengan kompleksitas $O(1)$. Jika pengguna diblokir oleh Super Admin:
- Semua sesi token aktif milik pengguna tersebut langsung dicabut (*revoked*).
- Setiap request berikutnya dengan token tersebut langsung ditolak dengan status `401 Unauthorized`.

---

## 3. Daftar Endpoint Lengkap

---

### 3.1 System & Diagnostics

#### 1. Health Check
Memeriksa status operasional runtime API server.
- **Method / Endpoint:** `GET /health`
- **Akses:** Public
- **Response `200 OK`:**
  ```json
  {
    "status": "ok",
    "uptime": 12450.5
  }
  ```

#### 2. Database Connection Check
Memeriksa integritas koneksi backend ke database PostgreSQL.
- **Method / Endpoint:** `GET /db-check`
- **Akses:** Public
- **Response `200 OK`:**
  ```json
  {
    "status": "ok",
    "database": "connected",
    "timestamp": "2026-11-12T10:00:00.000Z"
  }
  ```

---

### 3.2 Autentikasi (`/auth`)

#### 1. Register Pengguna Baru
Mendaftarkan akun pengguna baru (`role: user`).
- **Method / Endpoint:** `POST /auth/register`
- **Akses:** Public
- **Request Body:**
  ```json
  {
    "name": "Budi Pratama",
    "email": "budi@example.com",
    "password": "PasswordKuat123"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "status": "success",
    "user": {
      "id": "c6a1b2c3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
      "name": "Budi Pratama",
      "email": "budi@example.com",
      "role": "user"
    },
    "token": "a1b2c3d4e5f60718293a4b5c6d7e8f90..."
  }
  ```

#### 2. Login Pengguna
Melakukan autentikasi akun berdasarkan email dan password.
- **Method / Endpoint:** `POST /auth/login`
- **Akses:** Public
- **Request Body:**
  ```json
  {
    "email": "budi@example.com",
    "password": "PasswordKuat123"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "user": {
      "id": "c6a1b2c3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
      "name": "Budi Pratama",
      "email": "budi@example.com",
      "avatarUrl": null,
      "role": "user" // atau "app_admin"
    },
    "token": "a1b2c3d4e5f60718293a4b5c6d7e8f90..."
  }
  ```
- **Response Gagal (Akun Diblokir):**
  ```json
  {
    "status": "error",
    "message": "Akun Anda telah dinonaktifkan oleh administrator. Silakan hubungi dukungan sistem."
  }
  ```

#### 3. Cek Profil Login Sesi Aktif
Mengambil informasi pengguna yang sedang login saat ini.
- **Method / Endpoint:** `GET /auth/me`
- **Akses:** Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "user": {
      "id": "c6a1b2c3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
      "name": "Budi Pratama",
      "email": "budi@example.com",
      "role": "user",
      "avatarUrl": null
    }
  }
  ```

#### 4. Logout Pengguna
Mencabut (*destroy*) sesi token yang aktif.
- **Method / Endpoint:** `POST /auth/logout`
- **Akses:** Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "message": "Sesi berhasil ditutup."
  }
  ```

---

### 3.3 Profil Pengguna & Avatar (`/users`)

#### 1. Ambil Profil Detail Pengguna
- **Method / Endpoint:** `GET /users/me`
- **Akses:** Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "user": {
      "id": "c6a1b2c3-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
      "name": "Budi Pratama",
      "email": "budi@example.com",
      "avatarUrl": "/uploads/avatars/avatar-123.jpg",
      "role": "user",
      "createdAt": "2026-11-01T08:00:00.000Z"
    }
  }
  ```

#### 2. Perbarui Nama Lengkap
- **Method / Endpoint:** `PATCH /users/me`
- **Akses:** Authenticated User
- **Request Body:**
  ```json
  {
    "name": "Budi Pratama Putra"
  }
  ```

#### 3. Upload Foto Profil (Avatar)
- **Method / Endpoint:** `POST /users/me/avatar`
- **Akses:** Authenticated User
- **Content-Type:** `multipart/form-data`
- **Form Data Field:** `file` (File gambar: JPG, PNG, WebP; Maks. 2MB)
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "avatarUrl": "/uploads/avatars/avatar-user-1731400000.webp"
  }
  ```

#### 4. Hapus Foto Profil
Mengembalikan avatar pengguna ke inisial default.
- **Method / Endpoint:** `DELETE /users/me/avatar`
- **Akses:** Authenticated User

#### 5. Ubah Kata Sandi Akun
- **Method / Endpoint:** `PATCH /users/me/password`
- **Akses:** Authenticated User
- **Request Body:**
  ```json
  {
    "currentPassword": "PasswordLama123",
    "newPassword": "PasswordBaru456",
    "confirmPassword": "PasswordBaru456"
  }
  ```

#### 6. Mengambil File Avatar Publik
- **Method / Endpoint:** `GET /uploads/avatars/:filename`
- **Akses:** Public

---

### 3.4 Manajemen Perjalanan / Trips (`/trips`)

#### 1. Daftar Perjalanan Pengguna
Mengambil semua perjalanan di mana pengguna terdaftar sebagai pemilik (*creator*) atau anggota (*member*).
- **Method / Endpoint:** `GET /trips`
- **Akses:** Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "e8a2f1c0-1234-5678-abcd-ef0123456789",
        "trip_name": "Liburan ke Bali",
        "destination": "Bali, Indonesia",
        "trip_type": "group",
        "trip_code": "BALI2026",
        "start_date": "2026-12-20",
        "end_date": "2026-12-27",
        "status": "upcoming",
        "description": "Rencana tahun baru bersama teman kuliah",
        "role": "admin",
        "total_members": 5
      }
    ]
  }
  ```

#### 2. Ringkasan Metrik Perjalanan (Summary Counts)
- **Method / Endpoint:** `GET /trips/summary`
- **Akses:** Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": {
      "total_trips": 12,
      "upcoming_trips": 2,
      "ongoing_trips": 1,
      "completed_trips": 9
    }
  }
  ```

#### 3. Buat Perjalanan Baru
- **Method / Endpoint:** `POST /trips`
- **Akses:** Authenticated User
- **Request Body:**
  ```json
  {
    "trip_name": "Eksplorasi Raja Ampat",
    "destination": "Raja Ampat, Papua Barat",
    "trip_type": "group", // "solo" atau "group"
    "start_date": "2027-01-10",
    "end_date": "2027-01-17",
    "description": "Diving dan island hopping",
    "members": ["Andi", "Siti", "Rian"] // Opsional (hanya untuk group trip)
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "status": "success",
    "data": {
      "id": "f9b3c4d5-...",
      "trip_name": "Eksplorasi Raja Ampat",
      "trip_code": "RAJA9821",
      "trip_type": "group"
    }
  }
  ```

#### 4. Detail Perjalanan
- **Method / Endpoint:** `GET /trips/:id`
- **Akses:** Trip Member / Authenticated User

#### 5. Perbarui Informasi Perjalanan
- **Method / Endpoint:** `PATCH /trips/:id`
- **Akses:** Trip Owner / Admin
- **Request Body:**
  ```json
  {
    "trip_name": "Eksplorasi Raja Ampat VIP",
    "destination": "Raja Ampat, Papua Barat Daya",
    "start_date": "2027-01-11",
    "end_date": "2027-01-18",
    "description": "Update jadwal terbaru",
    "budget_notes": "Estimasi patungan per orang Rp 7.500.000"
  }
  ```

#### 6. Hapus Perjalanan
Menghapus perjalanan dan seluruh data terkait (*itinerary, transportasi, anggaran, checklist, anggota*).
- **Method / Endpoint:** `DELETE /trips/:id`
- **Akses:** Trip Owner / Admin

---

### 3.5 Anggota Rombongan (`/trips/:id/members`)

#### 1. Daftar Anggota Trip
- **Method / Endpoint:** `GET /trips/:id/members`
- **Akses:** Authenticated User (Anggota Trip)
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "name": "Budi Pratama",
        "role": "admin",
        "status": "active",
        "member_code": "TRIP-B01",
        "joined_at": "2026-11-01T08:00:00.000Z"
      }
    ]
  }
  ```

#### 2. Tambah Anggota ke Trip
Menambahkan anggota dan mengenerate `member_code` unik secara otomatis.
- **Method / Endpoint:** `POST /trips/:id/members`
- **Akses:** Trip Owner / Admin
- **Request Body:**
  ```json
  {
    "name": "Dewi Sartika"
  }
  ```

#### 3. Perbarui Data Anggota
- **Method / Endpoint:** `PATCH /trips/:id/members/:memberId`
- **Akses:** Trip Owner / Admin
- **Request Body:**
  ```json
  {
    "name": "Dewi Sartika, S.T.",
    "status": "active" // atau "inactive"
  }
  ```

#### 4. Keluarkan / Hapus Anggota
- **Method / Endpoint:** `DELETE /trips/:id/members/:memberId`
- **Akses:** Trip Owner / Admin

---

### 3.6 Agenda & Jadwal Aktivitas (`/trips/:id/itineraries`)

#### 1. Daftar Itinerary Perjalanan
- **Method / Endpoint:** `GET /trips/:id/itineraries`
- **Akses:** Authenticated User (Anggota Trip)
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "11111111-2222-3333-4444-555555555555",
        "date": "2026-12-21",
        "time": "09:00",
        "activity": "Snorkeling di Nusa Penida",
        "location": "Crystal Bay",
        "description": "Sewa perahu lokal dan bawa ganti baju"
      }
    ]
  }
  ```

#### 2. Tambah Agenda Baru
- **Method / Endpoint:** `POST /trips/:id/itineraries`
- **Akses:** Trip Owner / Admin
- **Request Body:**
  ```json
  {
    "activity": "Makan Siang Seafood",
    "date": "2026-12-21",
    "time": "12:30",
    "location": "Jimbaran",
    "description": "Menikmati sunset dan kuliner laut"
  }
  ```

#### 3. Detail Agenda
- **Method / Endpoint:** `GET /trips/:id/itineraries/:itineraryId`
- **Akses:** Authenticated User

#### 4. Perbarui Agenda
- **Method / Endpoint:** `PATCH /trips/:id/itineraries/:itineraryId`
- **Akses:** Trip Owner / Admin

#### 5. Hapus Agenda
- **Method / Endpoint:** `DELETE /trips/:id/itineraries/:itineraryId`
- **Akses:** Trip Owner / Admin

---

### 3.7 Transportasi Perjalanan (`/trips/:id/transportations`)

#### 1. Daftar Tiket & Moda Transportasi
- **Method / Endpoint:** `GET /trips/:id/transportations`
- **Akses:** Authenticated User (Anggota Trip)

#### 2. Tambah Transportasi
- **Method / Endpoint:** `POST /trips/:id/transportations`
- **Akses:** Trip Owner / Admin
- **Request Body:**
  ```json
  {
    "master_transportation_type_id": "uuid-master-pesawat",
    "type": "Pesawat",
    "provider": "Garuda Indonesia GA-404",
    "departure": "CGK (Jakarta)",
    "destination": "DPS (Bali)",
    "departure_time": "2026-12-20T06:00:00.000Z",
    "arrival_time": "2026-12-20T08:50:00.000Z",
    "description": "Terminal 3 Gate 12, PNR: ABC123"
  }
  ```

#### 3. Perbarui Transportasi
- **Method / Endpoint:** `PATCH /trips/:id/transportations/:transportationId`
- **Akses:** Trip Owner / Admin

#### 4. Hapus Transportasi
- **Method / Endpoint:** `DELETE /trips/:id/transportations/:transportationId`
- **Akses:** Trip Owner / Admin

---

### 3.8 Anggaran & Pos Kategori Biaya (`/trips/:id/budget-categories`)

#### 1. Daftar Kategori Anggaran
Mengembalikan daftar pos biaya beserta nominal yang dialokasikan dan jumlah yang telah dibelanjakan.
- **Method / Endpoint:** `GET /trips/:id/budget-categories`
- **Akses:** Authenticated User (Anggota Trip)
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "cat-uuid-1",
        "name": "Akomodasi & Hotel",
        "allocated_amount": 5000000,
        "spent_amount": 4200000,
        "notes": "Villa 3 kamar di Seminyak"
      }
    ]
  }
  ```

#### 2. Tambah Kategori Anggaran
- **Method / Endpoint:** `POST /trips/:id/budget-categories`
- **Akses:** Trip Owner / Admin
- **Request Body:**
  ```json
  {
    "master_budget_category_id": "uuid-master-kuliner",
    "name": "Kuliner & Makan",
    "allocated_amount": 3500000,
    "notes": "Termasuk sarapan dan makan malam bersama"
  }
  ```

#### 3. Ringkasan Finansial Perjalanan (Budget Summary)
Menghitung total estimasi, total pengeluaran riil, sisa saldo, dan persentase penggunaan budget.
- **Method / Endpoint:** `GET /trips/:id/budget-summary`
- **Akses:** Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": {
      "total_budget": 8500000,
      "total_spent": 4200000,
      "remaining_budget": 4300000,
      "spent_percentage": 49.4
    }
  }
  ```

#### 4. Perbarui Kategori Anggaran
- **Method / Endpoint:** `PATCH /trips/:id/budget-categories/:categoryId`
- **Akses:** Trip Owner / Admin

#### 5. Hapus Kategori Anggaran
- **Method / Endpoint:** `DELETE /trips/:id/budget-categories/:categoryId`
- **Akses:** Trip Owner / Admin

---

### 3.9 Pencatatan Pengeluaran Riil (`/trips/:id/expenses`)

#### 1. Daftar Pengeluaran
- **Method / Endpoint:** `GET /trips/:id/expenses`
- **Query Params:** `?category_id=...` (Opsional filter pos biaya)
- **Akses:** Authenticated User (Anggota Trip)

#### 2. Catat Pengeluaran Baru
- **Method / Endpoint:** `POST /trips/:id/expenses`
- **Akses:** Trip Owner / Admin
- **Request Body:**
  ```json
  {
    "budget_category_id": "cat-uuid-1",
    "amount": 1500000,
    "expense_date": "2026-12-21",
    "description": "Pembayaran DP Villa Hari ke-1",
    "notes": "Dibayar via transfer BCA"
  }
  ```

#### 3. Perbarui Pengeluaran
- **Method / Endpoint:** `PATCH /trips/:id/expenses/:expenseId`
- **Akses:** Trip Owner / Admin

#### 4. Hapus Pengeluaran
- **Method / Endpoint:** `DELETE /trips/:id/expenses/:expenseId`
- **Akses:** Trip Owner / Admin

---

### 3.10 Checklist Barang Bawaan Master (`/trips/:id/checklists`)

#### 1. Daftar Item Checklist Rombongan
- **Method / Endpoint:** `GET /trips/:id/checklists`
- **Akses:** Authenticated User (Anggota Trip)

#### 2. Tambah Item Checklist Rombongan
- **Method / Endpoint:** `POST /trips/:id/checklists`
- **Akses:** Trip Owner / Admin
- **Request Body:**
  ```json
  {
    "item": "Obat-obatan Pribadi & Kotak P3K"
  }
  ```

#### 3. Perbarui / Hapus Item Checklist
- **Edit Item:** `PATCH /trips/:id/checklists/:checklistId` (Body: `{ "item": "..." }`)
- **Hapus Item:** `DELETE /trips/:id/checklists/:checklistId`

---

### 3.11 Portal Perjalanan Anggota / Member Portal (`/member`)

Modul ini mendukung **Dual-Authentication**: dapat diakses melalui `X-Member-Token` (bagi anggota rombongan dengan *Access Code*) atau melalui `Authorization: Bearer <user_token>` (bagi pemilik trip/user).

#### 1. Autentikasi Kode Akses Anggota
Memvalidasi kode akses unik anggota rombongan.
- **Method / Endpoint:** `POST /member/auth`
- **Akses:** Public
- **Request Body:**
  ```json
  {
    "code": "BALI2026-M01"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "token": "member_tok_abc123456789...",
    "trip": {
      "id": "uuid-trip",
      "trip_name": "Liburan ke Bali",
      "destination": "Bali, Indonesia",
      "start_date": "2026-12-20",
      "end_date": "2026-12-27"
    },
    "member": {
      "id": "uuid-member",
      "name": "Dewi Sartika",
      "member_code": "BALI2026-M01",
      "role": "member"
    }
  }
  ```

#### 2. Ambil Rencana Perjalanan Anggota
- **Method / Endpoint:** `GET /member/trip`
- **Akses:** Member Token / Authenticated User
- **Query Params:** `?trip_id=...` (Opsional jika login sebagai user)
- **Response `200 OK`:** Mengembalikan detail trip, itinerary, dan data transportasi.

#### 3. Ambil Rujukan Patungan Biaya (Read-Only)
- **Method / Endpoint:** `GET /member/budget-summary`
- **Akses:** Member Token / Authenticated User

#### 4. Checklist Anggota (Shared + Personal)
Mengembalikan gabungan item kebutuhan trip dari admin dan item checklist khusus milik anggota bersangkutan beserta status centang selesai (*completed*).
- **Method / Endpoint:** `GET /member/checklists`
- **Akses:** Member Token / Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": {
      "items": [
        {
          "id": "uuid-item-1",
          "item": "Charger HP & Powerbank",
          "source": "trip", // "trip" atau "personal"
          "is_completed": true
        },
        {
          "id": "uuid-item-2",
          "item": "Jaket Tebal & Sarung Tangan",
          "source": "personal",
          "is_completed": false
        }
      ],
      "summary": {
        "total_items": 10,
        "completed_items": 4,
        "pending_items": 6,
        "personal_count": 2,
        "progress_percentage": 40.0
      }
    }
  }
  ```

#### 5. Tambah Item Checklist Pribadi (Kuota Maks. 5)
- **Method / Endpoint:** `POST /member/checklists`
- **Akses:** Member Token / Authenticated User
- **Request Body:**
  ```json
  {
    "item": "Kacamata Renang",
    "is_completed": false
  }
  ```

#### 6. Toggle Selesai / Ubah Checklist Pribadi
- **Method / Endpoint:** `PATCH /member/checklists/:checklistId`
- **Akses:** Member Token / Authenticated User
- **Request Body:**
  ```json
  {
    "is_completed": true
  }
  ```

#### 7. Hapus Item Checklist Pribadi
- **Method / Endpoint:** `DELETE /member/checklists/:checklistId`
- **Akses:** Member Token / Authenticated User

#### 8. Pengeluaran Pribadi Anggota
- **List Pengeluaran:** `GET /member/expenses`
- **Tambah Pengeluaran:** `POST /member/expenses` (Body: `{ "description": "Beli Oleh-Oleh", "amount": 250000, "expense_date": "2026-12-22" }`)
- **Ubah Pengeluaran:** `PATCH /member/expenses/:expenseId`
- **Hapus Pengeluaran:** `DELETE /member/expenses/:expenseId`

#### 9. Logout Anggota
- **Method / Endpoint:** `POST /member/logout`
- **Akses:** Member Token

---

### 3.12 Master Data Global (`/master`)

Endpoint publik dan terautentikasi untuk data referensi bawaan sistem:

#### 1. Daftar Moda Transportasi Aktif
- **Method / Endpoint:** `GET /master/transportation-types`
- **Akses:** Public / Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      { "id": "uuid-1", "name": "Pesawat", "icon": "Plane", "sort_order": 1 },
      { "id": "uuid-2", "name": "Kereta Api", "icon": "Train", "sort_order": 2 },
      { "id": "uuid-3", "name": "Mobil Rental", "icon": "Car", "sort_order": 3 }
    ]
  }
  ```

#### 2. Daftar Kategori Anggaran Aktif
- **Method / Endpoint:** `GET /master/budget-categories`
- **Akses:** Public / Authenticated User
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      { "id": "uuid-1", "name": "Akomodasi & Hotel", "description": "Biaya penginapan dan villa", "sort_order": 1 },
      { "id": "uuid-2", "name": "Transportasi", "description": "Tiket perjalanan dan bensin", "sort_order": 2 },
      { "id": "uuid-3", "name": "Konsumsi & Makanan", "description": "Makan dan kuliner", "sort_order": 3 }
    ]
  }
  ```

---

### 3.13 Panel Super Admin Global (`/admin`)

> ⚠️ **Catatan Otorisasi:**
> Seluruh rute di bawah ini diproteksi ketat menggunakan guard `requireAppAdmin`. Hanya pengguna dengan `role: "app_admin"` yang diizinkan mengakses. Upaya akses tanpa role admin akan ditolak dengan `403 Forbidden`.

#### 1. Ringkasan Ekosistem Global (Dashboard Overview)
- **Method / Endpoint:** `GET /admin/overview`
- **Akses:** Super Admin (`app_admin`)
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": {
      "counts": {
        "totalUsers": 248,
        "totalTrips": 89,
        "totalMembers": 412,
        "upcomingTrips": 34,
        "ongoingTrips": 8,
        "completedTrips": 47
      },
      "recentUsers": [ ... ],
      "recentTrips": [ ... ],
      "recentLogs": [ ... ]
    }
  }
  ```

#### 2. Manajemen Akun Pengguna (User Management)
- **Method / Endpoint:** `GET /admin/users`
- **Akses:** Super Admin (`app_admin`)
- **Query Params:**
  - `page`: nomor halaman (default: `1`)
  - `limit`: limit per halaman (default: `20`)
  - `search`: cari nama atau email
  - `role`: filter peran (`user` atau `app_admin`)
  - `status`: filter status (`active` atau `blocked`)
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "uuid-user-1",
        "name": "Ahmad Dani",
        "email": "dani@example.com",
        "role": "user",
        "is_blocked": false,
        "created_at": "2026-11-01T10:00:00.000Z",
        "total_trips": 3
      }
    ],
    "pagination": { "total": 248, "page": 1, "limit": 20, "totalPages": 13 }
  }
  ```

#### 3. Blokir Pengguna (Block Account)
Memblokir akun pengguna, mencabut seluruh sesi tokennya seketika, dan mencatat alasan blokir pada audit trail.
- **Method / Endpoint:** `POST /admin/users/:id/block`
- **Akses:** Super Admin (`app_admin`)
- **Request Body:**
  ```json
  {
    "reason": "Terindikasi melakukan aktivitas spam pada deskripsi trip"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "message": "Akun pengguna berhasil diblokir dan sesi telah dicabut."
  }
  ```

#### 4. Buka Blokir Pengguna (Unblock Account)
- **Method / Endpoint:** `POST /admin/users/:id/unblock`
- **Akses:** Super Admin (`app_admin`)

#### 5. Monitoring Seluruh Perjalanan (Strictly Read-Only)
- **Method / Endpoint:** `GET /admin/trips`
- **Akses:** Super Admin (`app_admin`)
- **Query Params:** `?page=1&limit=20&search=bali&trip_type=group&status=ongoing`

#### 6. Detail Pemantauan Perjalanan Lengkap
Mengambil audit detail mendalam suatu perjalanan (pemilik, anggota, itinerary, transportasi, dan kategori budget).
- **Method / Endpoint:** `GET /admin/trips/:id`
- **Akses:** Super Admin (`app_admin`)

#### 7. Pengelolaan Data Master (CRUD)
- **List All Budget Categories:** `GET /admin/master/budget-categories`
- **Tambah Budget Category:** `POST /admin/master/budget-categories` (Body: `{ "name": "Asuransi", "description": "Proteksi perjalanan", "sort_order": 7 }`)
- **Ubah Budget Category:** `PUT /admin/master/budget-categories/:id` (Body: `{ "name": "...", "is_active": false }`)
- **Hapus Budget Category:** `DELETE /admin/master/budget-categories/:id`
- **List All Transportation Types:** `GET /admin/master/transportation-types`
- **Tambah Transport Type:** `POST /admin/master/transportation-types` (Body: `{ "name": "Helikopter", "icon": "Plane", "sort_order": 9 }`)
- **Ubah Transport Type:** `PUT /admin/master/transportation-types/:id`
- **Hapus Transport Type:** `DELETE /admin/master/transportation-types/:id`

#### 8. Pengaturan Parameter Aplikasi (App Settings)
- **Ambil Pengaturan:** `GET /admin/settings`
- **Perbarui Pengaturan:** `PUT /admin/settings`
- **Request Body:**
  ```json
  {
    "settings": {
      "app_name": "Holidayku",
      "max_members_per_trip": "50",
      "max_personal_checklists": "5"
    }
  }
  ```

#### 9. Log Aktivitas & Jejak Audit Sistem (Audit Trail)
- **Method / Endpoint:** `GET /admin/activity-logs`
- **Akses:** Super Admin (`app_admin`)
- **Query Params:** `?page=1&limit=20&action=admin_login&entity_type=auth`
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": "uuid-log",
        "actor_email": "admin@holidayku.dev",
        "action": "block_user",
        "entity_type": "user",
        "entity_id": "uuid-user-target",
        "outcome": "success",
        "details": {
          "reason": "Pelanggaran ketentuan layanan"
        },
        "created_at": "2026-11-12T09:30:00.000Z"
      }
    ],
    "pagination": { "total": 45, "page": 1, "limit": 20, "totalPages": 3 }
  }
  ```

---

### 3.14 Geocoding & Pencarian Lokasi (`/api/locations`)

Endpoint proksi backend BFF untuk pencarian destinasi cepat dengan prioritas lokasi Indonesia:
- **Method / Endpoint:** `GET /api/locations/search`
- **Akses:** Public
- **Query Params:** `?q=bali` (Minimal 3 karakter, Maksimal 150 karakter)
- **Response `200 OK`:**
  ```json
  {
    "status": "success",
    "data": [
      {
        "name": "Denpasar",
        "country": "Indonesia",
        "state": "Bali",
        "full_name": "Denpasar, Bali, Indonesia",
        "lat": -8.670458,
        "lon": 115.212629
      }
    ]
  }
  ```

---

## 4. Contoh Penggunaan (Code Snippets)

### 4.1 Menggunakan cURL

```bash
# 1. Login untuk mendapatkan Bearer Token
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"budi@example.com","password":"PasswordKuat123"}'

# 2. Mengambil daftar perjalanan dengan Bearer Token
curl -X GET http://localhost:3001/trips \
  -H "Authorization: Bearer <TOKEN_DARI_LOGIN>"

# 3. Masuk ke Portal Anggota menggunakan X-Member-Token
curl -X GET http://localhost:3001/member/trip \
  -H "X-Member-Token: <TOKEN_DARI_MEMBER_AUTH>"
```

### 4.2 Menggunakan TypeScript Fetch Client

```typescript
const BASE_URL = "http://localhost:3001";

// Fungsi Helper Request Terautentikasi
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const json = await response.json();
  if (!response.ok || json.status !== "success") {
    throw new Error(json.message || "Permintaan API gagal");
  }

  return json.data;
}

// Contoh Pemanggilan: Membuat Trip Baru
interface CreateTripPayload {
  trip_name: string;
  destination: string;
  trip_type: "solo" | "group";
  start_date: string;
  end_date: string;
}

async function createNewTrip(token: string, payload: CreateTripPayload) {
  return await apiRequest("/trips", {
    method: "POST",
    body: JSON.stringify(payload),
  }, token);
}
```

---

## 5. Ringkasan Matriks Endpoint API

| Modul | Endpoint | Method | Akses Minimum |
| :--- | :--- | :---: | :--- |
| **System** | `/health` | `GET` | Public |
| **System** | `/db-check` | `GET` | Public |
| **Auth** | `/auth/register` | `POST` | Public |
| **Auth** | `/auth/login` | `POST` | Public |
| **Auth** | `/auth/me` | `GET` | User |
| **Auth** | `/auth/logout` | `POST` | User |
| **Users** | `/users/me` | `GET`, `PATCH` | User |
| **Users** | `/users/me/avatar` | `POST`, `DELETE` | User |
| **Users** | `/users/me/password` | `PATCH` | User |
| **Trips** | `/trips` | `GET`, `POST` | User |
| **Trips** | `/trips/summary` | `GET` | User |
| **Trips** | `/trips/:id` | `GET`, `PATCH`, `DELETE` | Member / Admin Trip |
| **Members** | `/trips/:id/members` | `GET`, `POST` | Member / Admin Trip |
| **Members** | `/trips/:id/members/:memberId` | `PATCH`, `DELETE` | Admin Trip |
| **Itineraries**| `/trips/:id/itineraries` | `GET`, `POST` | Member / Admin Trip |
| **Itineraries**| `/trips/:id/itineraries/:itineraryId` | `GET`, `PATCH`, `DELETE` | Member / Admin Trip |
| **Transport** | `/trips/:id/transportations` | `GET`, `POST` | Member / Admin Trip |
| **Transport** | `/trips/:id/transportations/:id` | `GET`, `PATCH`, `DELETE`| Member / Admin Trip |
| **Budgets** | `/trips/:id/budget-categories` | `GET`, `POST` | Member / Admin Trip |
| **Budgets** | `/trips/:id/budget-categories/:id` | `GET`, `PATCH`, `DELETE`| Member / Admin Trip |
| **Budgets** | `/trips/:id/budget-summary` | `GET` | Member / Admin Trip |
| **Expenses** | `/trips/:id/expenses` | `GET`, `POST` | Member / Admin Trip |
| **Expenses** | `/trips/:id/expenses/:id` | `GET`, `PATCH`, `DELETE`| Member / Admin Trip |
| **Checklist**| `/trips/:id/checklists` | `GET`, `POST` | Member / Admin Trip |
| **Checklist**| `/trips/:id/checklists/:id` | `GET`, `PATCH`, `DELETE`| Member / Admin Trip |
| **Member Portal**| `/member/auth` | `POST` | Public |
| **Member Portal**| `/member/trip` | `GET` | Member / User |
| **Member Portal**| `/member/budget-summary` | `GET` | Member / User |
| **Member Portal**| `/member/checklists` | `GET`, `POST` | Member / User |
| **Member Portal**| `/member/checklists/:id` | `PATCH`, `DELETE` | Member / User |
| **Member Portal**| `/member/expenses` | `GET`, `POST` | Member / User |
| **Member Portal**| `/member/expenses/:id` | `PATCH`, `DELETE` | Member / User |
| **Member Portal**| `/member/logout` | `POST` | Member |
| **Master Data** | `/master/transportation-types` | `GET` | Public / User |
| **Master Data** | `/master/budget-categories` | `GET` | Public / User |
| **Admin** | `/admin/overview` | `GET` | Super Admin (`app_admin`) |
| **Admin** | `/admin/users` | `GET` | Super Admin (`app_admin`) |
| **Admin** | `/admin/users/:id/block` | `POST` | Super Admin (`app_admin`) |
| **Admin** | `/admin/users/:id/unblock` | `POST` | Super Admin (`app_admin`) |
| **Admin** | `/admin/trips` | `GET` | Super Admin (`app_admin`) |
| **Admin** | `/admin/trips/:id` | `GET` | Super Admin (`app_admin`) |
| **Admin** | `/admin/master/budget-categories` | `GET`, `POST` | Super Admin (`app_admin`) |
| **Admin** | `/admin/master/budget-categories/:id` | `PUT`, `DELETE` | Super Admin (`app_admin`) |
| **Admin** | `/admin/master/transportation-types` | `GET`, `POST` | Super Admin (`app_admin`) |
| **Admin** | `/admin/master/transportation-types/:id`| `PUT`, `DELETE` | Super Admin (`app_admin`) |
| **Admin** | `/admin/settings` | `GET`, `PUT` | Super Admin (`app_admin`) |
| **Admin** | `/admin/activity-logs` | `GET` | Super Admin (`app_admin`) |
| **Locations** | `/api/locations/search` | `GET` | Public (BFF) |
