# Holidayku - Atur Trip Sesukamu! 🌴✈️

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Elysia.js](https://img.shields.io/badge/Elysia.js-latest-black?style=flat-square&logo=elysia)](https://elysiajs.com/)
[![Bun](https://img.shields.io/badge/Bun-Runtime-black?style=flat-square&logo=bun)](https://bun.sh/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?style=flat-square&logo=postgresql)](https://www.postgresql.org/)

**Holidayku** adalah platform web modern untuk merencanakan, mengorganisasi, dan memantau seluruh kebutuhan liburan serta perjalanan wisata dalam satu tempat. 

Mulai dari pembuatan trip (*Solo* maupun *Group*), penyusunan jadwal aktivitas (*Itinerary*), pencatatan estimasi dan realisasi anggaran (*Budgeting*), koordinasi transportasi, persiapan daftar bawaan (*Packing Checklist*), hingga pembagian akses anggota melalui *Trip Code*. Selain itu, Holidayku dilengkapi dengan **Panel Admin Aplikasi Global** khusus untuk memantau ekosistem pengguna, trip, master data, dan log aktivitas platform.

---

## 🌟 Fitur Utama

### 1. 🔐 Autentikasi & Multi-Role User
- **Pemisahan Role Terintegrasi:**
  - **Admin Trip / Pengguna Biasa (`user`)**: Mengelola dan menyusun perjalanan sendiri serta berkolaborasi dengan rombongan.
  - **Admin Aplikasi (`app_admin`)**: Memiliki hak akses khusus ke dashboard global platform (`/admin`).
- **Registrasi Cerdas:** Validasi format data, indikator kekuatan kata sandi (*password strength meter*), dan pengisian otomatis ke halaman login setelah akun dibuat.
- **Login Fleksibel & Aman:** Menggunakan session cookie terproteksi dengan pengalihan deterministik berdasarkan role pengguna (`/dashboard` atau `/admin`).
- **Akun Demo Pengembangan Cepat:** Tombol 1-klik untuk auto-fill dan copy kredensial akun bawaan development (*Admin Trip* dan *Admin Aplikasi*).
- **Manajemen Profil:** Pengguna dan Admin dapat memperbarui nama, bio, avatar/foto profil, serta kata sandi dengan verifikasi keamanan.

### 2. 🗺️ Manajemen Trip & Dashboard Trip (Admin Trip)
- **Pembuatan Trip Baru (*Create Trip Wizard*):**
  - Pemilihan tipe perjalanan: **Solo Trip** atau **Group Trip**.
  - Form anggota dinamis: Bagian daftar anggota otomatis disembunyikan untuk *Solo Trip* dan dimunculkan untuk *Group Trip*.
  - Pemilihan destinasi, rentang tanggal kalender, perkiraan anggaran, dan upload gambar sampul trip.
- **Daftar & Pengelolaan Trip (*Manage Trips*):**
  - Pencarian dan filter berdasarkan status (*Upcoming*, *Ongoing*, *Completed*).
  - Tampilan kartu informatif, fitur alih trip aktif (*Trip Switcher*), edit, dan hapus trip.
- **Ringkasan Trip (*Trip Overview Dashboard*):**
  - Penghitung mundur waktu perjalanan (*countdown timer*).
  - Indikator progres rencana, widget agenda terdekat, ringkasan pengeluaran, dan daftar anggota aktif.

### 3. 📅 Penyusun Jadwal Aktivitas (*Itinerary Planner*)
- Penyusunan jadwal harian dengan tab navigasi multi-hari.
- Pencatatan aktivitas dengan waktu mulai, judul kegiatan, lokasi, estimasi biaya, dan catatan tambahan.
- Status aktivitas (Direncanakan, Sedang Berlangsung, Selesai) untuk pelacakan mudah di lapangan.

### 4. 💰 Manajemen Anggaran & Pengeluaran (*Budget & Expenses*)
- Pelacakan perbandingan antara **Total Anggaran** dan **Pengeluaran Riil**.
- Visualisasi persentase penggunaan budget dengan peringatan dinamis ketika mendekati atau melampaui batas (*over-budget*).
- Kategori pengeluaran terstruktur: *Makanan & Kuliner, Penginapan, Transportasi, Tiket & Wisata, Belanja, dan Lainnya*.
- Pencatatan pihak pembayar (*payer*) dan alokasi biaya per anggota rombongan.

### 5. 🚆 Manajemen Transportasi (*Transportation Hub*)
- Pengorganisasian seluruh tiket perjalanan: Pesawat, Kereta Api, Bus, Mobil Rental, Kapal Feri, hingga Kendaraan Pribadi.
- Detail jadwal keberangkatan & kedatangan, stasiun/bandara asal dan tujuan, kode booking/PNR, nomor kursi, dan terminal/gate.

### 6. 🎒 Daftar Bawaan (*Packing Checklist*)
- Checklist barang bawaan terorganisasi per kategori (*Dokumen & Finansial, Pakaian, Elektronik, Obat-obatan, Perlengkapan Mandi, dll.*).
- Indikator progres pengepakan interaktif untuk memastikan tidak ada perlengkapan yang tertinggal.
- Kemudahan menambah, menandai selesai, atau menghapus item daftar bawaan.

### 7. 👥 Kolaborasi & Akses Anggota (*Trip Code Access*)
- Setiap grup trip memiliki **Kode Trip Unik** yang dapat dibagikan kepada peserta perjalanan.
- **Halaman Khusus Anggota (`/member-trip/[code]`):** Member dapat melihat rangkuman perjalanan, jadwal itinerary, daftar transportasi, dan checklist barang tanpa harus menjadi admin trip.

### 8. 🛡️ Panel Administrasi Aplikasi Global (`/admin`)
- **Dashboard Ringkasan Global:** Metrik total pengguna terdaftar, total trip di sistem, trip aktif, statistik pertumbuhan, dan status server.
- **Manajemen Pengguna (`/admin/users`):** Daftar seluruh pengguna, pencarian, filter status/role, jumlah trip per pengguna, dan modal detail akun.
- **Monitoring Trip Global (`/admin/trips` & `/admin/trips/[id]`):** Pemantauan *read-only* terhadap seluruh trip yang dibuat di sistem beserta detail jadwal, anggaran, dan anggota.
- **Master Data (`/admin/master-data`):** Pengelolaan kategori anggaran dan tipe transportasi terstandarisasi (Tambah, Edit, Toggle Aktif/Nonaktif, Hapus).
- **Log Aktivitas Sistem (`/admin/activity-logs`):** Jejak audit tindakan user dan admin untuk pemantauan keamanan.
- **Pengaturan Global (`/admin/settings`):** Konfigurasi sistem, batas maksimal trip, dan toggle mode pemeliharaan (*maintenance mode*).
- **Admin Shell Khusus:** Layout terpisah dengan dropdown avatar profil dan fitur logout langsung dari navbar.

---

## 💻 Tech Stack

| Layer | Teknologi | Deskripsi |
| :--- | :--- | :--- |
| **Frontend** | [Next.js 16](https://nextjs.org/) (App Router) | Framework React modern dengan Server & Client Components |
| **UI & Styling** | [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/) | Desain responsif, clean aesthetic, dan performa tinggi |
| **Icons** | [Lucide React](https://lucide.dev/) | Kumpulan ikon SVG konsisten dan ringan |
| **Backend API** | [Elysia.js](https://elysiajs.com/) | Framework backend TypeScript super cepat berbasis Web Standard |
| **Runtime** | [Bun](https://bun.sh/) & [Node.js](https://nodejs.org/) | Eksekusi backend kilat dan kompatibilitas paket npm |
| **Database** | [PostgreSQL](https://www.postgresql.org/) | Basis data relasional tangguh |
| **DB Driver** | [postgres](https://github.com/porsager/postgres) | Klien PostgreSQL tercepat untuk Node/Bun |
| **Security** | [bcryptjs](https://www.npmjs.com/package/bcryptjs) & Session Cookie | Enkripsi kata sandi kuat dan manajemen sesi berbasis cookie |

---

## 📁 Struktur Monorepo

```text
holidayku-app/
├── apps/
│   ├── api/                     # Backend Elysia.js
│   │   ├── scripts/             # Skrip baseline DB & seeding data admin
│   │   │   ├── baseline-schema.sql # Skema DDL lengkap, bersih & idempotent
│   │   │   ├── init-db.ts          # Safe database schema initialization runner
│   │   │   └── seed-app-admin.ts   # Provisioning akun admin aplikasi
│   │   ├── src/
│   │   │   ├── index.ts         # Endpoint REST API (Auth, Trips, Admin, Master Data)
│   │   │   ├── db.ts            # Koneksi PostgreSQL
│   │   │   └── seed.ts          # Seeding data awal
│   │   ├── test/                # Unit & Integration test (Bun Test)
│   │   └── package.json
│   │
│   └── web/                     # Frontend Next.js (App Router)
│       ├── app/
│       │   ├── (auth)/          # Halaman Login & Registrasi
│       │   ├── admin/           # Dashboard Admin Aplikasi Global (/admin/*)
│       │   │   ├── activity-logs/
│       │   │   ├── master-data/
│       │   │   ├── profile/
│       │   │   ├── settings/
│       │   │   ├── trips/
│       │   │   └── users/
│       │   ├── dashboard/       # Dashboard Admin Trip (/dashboard/*)
│       │   │   ├── budget/
│       │   │   ├── checklist/
│       │   │   ├── create-trip/
│       │   │   ├── itinerary/
│       │   │   ├── manage-trips/
│       │   │   ├── profile/
│       │   │   └── transportation/
│       │   ├── member-trip/     # Halaman Publik/Anggota via Trip Code
│       │   └── layout.tsx
│       ├── components/          # Komponen UI Reusable, DashboardShell & AdminShell
│       └── package.json
│
├── package.json                 # Monorepo root scripts (concurrently)
└── README.md
```

---

## 🔑 Akun Bawaan Development

Untuk mempermudah pengujian alur multi-role secara lokal, sistem telah menyediakan akun demo default yang dapat langsung diisi melalui tombol **"Gunakan Akun"** di halaman `/login`:

| Tipe Akun | Email | Kata Sandi | Role | Halaman Tujuan |
| :--- | :--- | :--- | :--- | :--- |
| **Akun Trip (User)** | `admin@holidayku.dev` | `admin123456` | `user` | `/dashboard` |
| **Akun Admin Aplikasi** | `appadmin@holidayku.dev` | `Admin@12345` | `app_admin` | `/admin` |

---

## 🚀 Panduan Memulai (*Getting Started*)

### 1. Prasyarat Sistem
Pastikan perangkat Anda telah terpasang:
- **Node.js** (v20+ disarankan) & **npm**
- **Bun** (v1.0+ untuk menjalankan backend Elysia & test suite)
- **PostgreSQL** (Database server aktif)

### 2. Kloning Repositori
```bash
git clone https://github.com/mulfiindra/holidayku-app.git
cd holidayku-app
```

### 3. Instalasi Dependensi
Jalankan instalasi dependensi pada root dan masing-masing sub-aplikasi:
```bash
# Install root dependencies
npm install

# Install Web dependencies
cd apps/web && npm install && cd ../..

# Install API dependencies
cd apps/api && bun install && cd ../..
```

### 4. Konfigurasi Lingkungan (*Environment Variables*)

#### Backend (`apps/api/.env`)
Buat file `.env` di dalam folder `apps/api/`:
```env
PORT=3001
DATABASE_URL=postgres://username:password@localhost:5432/holidayku_db
NODE_ENV=development
```

#### Frontend (`apps/web/.env.local`)
Buat file `.env.local` di dalam folder `apps/web/`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 5. Migrasi & Seeding Database
Jalankan skrip inisialisasi tabel, skema, dan akun admin aplikasi:
```bash
cd apps/api

# Inisialisasi skema basis data lengkap (idempotent baseline schema)
bun run db:init

# Inisialisasi Akun Admin Aplikasi
APP_ADMIN_NAME="Super Admin" APP_ADMIN_EMAIL="admin@holidayku.dev" APP_ADMIN_PASSWORD="admin_secure_password" bun run db:seed

cd ../..
```

### 6. Menjalankan Aplikasi
Jalankan frontend dan backend secara bersamaan dari root project:
```bash
npm run dev
```

Aplikasi dapat diakses melalui browser:
- **Frontend (Web):** [http://localhost:3000](http://localhost:3000)
- **Backend (API):** [http://localhost:3001](http://localhost:3001)

---

## 🧪 Pengujian (*Testing*)

### Backend Unit & Integration Tests (Bun Test)
Backend dilengkapi pengujian menyeluruh mencakup otorisasi role admin, trip management, dan budgeting:
```bash
cd apps/api
bun test
```
*Hasil: 36/36 tests passed.*

### Frontend TypeScript Verification
Pastikan seluruh komponen dan halaman bebas dari kesalahan tipe:
```bash
cd apps/web
npx tsc --noEmit
```

---

## 🛣️ Roadmap & Status Proyek

- [x] Landing Page interaktif & responsif
- [x] Sistem Autentikasi (Register, Login, Session, Profil)
- [x] Pemisahan Role (Admin Trip & Admin Aplikasi)
- [x] Pembuatan Trip Kondisional (*Solo Trip* vs *Group Trip*)
- [x] Manajemen Trip & Pemilih Trip Aktif (*Trip Switcher*)
- [x] Penyusun Rencana Aktivitas Harian (*Itinerary Planner*)
- [x] Manajemen Anggaran & Biaya Per Anggota (*Budgeting*)
- [x] Manajemen Transportasi & Tiket Perjalanan
- [x] Checklist Barang Bawaan Berkelompok (*Packing List*)
- [x] Akses Anggota Trip Melalui Trip Code publik
- [x] Panel Admin Aplikasi Global (Users, Trips Monitoring, Master Data, Activity Logs, Settings, Profile)
- [ ] Ekspor Jadwal & Anggaran ke format PDF/Excel
- [ ] Integrasi Notifikasi Pengingat Jadwal Perjalanan

---

## 👨‍💻 Penulis (*Author*)

**Mulfi Indra Gunawan**
- GitHub: [@mulfiindra](https://github.com/mulfiindra)

---

*Holidayku - Atur Trip Sesukamu!*