# Holidayku Frontend Web 🌴✈️

Aplikasi web frontend untuk platform **Holidayku**, dibangun menggunakan [Next.js 16.4](https://nextjs.org/) (App Router), [React 19](https://react.dev/), [TypeScript 5](https://www.typescriptlang.org/), dan [Tailwind CSS v4](https://tailwindcss.com/).

Direktori ini mencakup seluruh antarmuka pengguna (*Landing Page*, *Dashboard Admin Trip*, *Panel Super Admin*, dan *Portal Anggota Tamu*), arsitektur BFF (*Backend-for-Frontend*) Proxy di Next.js Route Handlers, manajemen sesi berbasis *HTTP-only cookie*, serta dukungan global **Dark Mode** dan **Bilingual (`ID` / `EN`)**.

> **Dokumentasi Backend API:** Untuk spesifikasi payload request/response lengkap dan arsitektur server backend ElysiaJS, lihat **[`apps/api/README.md`](../api/README.md)**.

---

## 📑 Daftar Isi
1. [🛠️ Persiapan Lingkungan & Instalasi](#%EF%B8%8F-persiapan-lingkungan--instalasi)
2. [🏃 Menjalankan Server, Build & Pemeriksaan](#-menjalankan-server-build--pemeriksaan)
3. [📂 Struktur Direktori](#-struktur-direktori)
4. [🌐 Arsitektur Frontend & BFF Proxy](#1-arsitektur-frontend--bff-proxy)
5. [🔐 Autentikasi, Sesi & Route Guard (RBAC)](#2-autentikasi-sesi--route-guard-rbac)
6. [🎨 Tema Global (Dark Mode) & Bilingual (`i18n`)](#3-tema-global-dark-mode--bilingual-i18n)
7. [🗺️ Peta Halaman & Rute Aplikasi](#4-peta-halaman--rute-aplikasi)
8. [🔌 Ringkasan Matriks BFF API Routes (`/api/*`)](#5-ringkasan-matriks-bff-api-routes-api)

---

## 🛠️ Persiapan Lingkungan & Instalasi

### 1. Prasyarat Sistem
- **Runtime:** [Node.js](https://nodejs.org/) (v20 atau lebih tinggi) & `npm`
- **Backend API:** Service `apps/api` berjalan aktif pada `http://localhost:3001` (lihat [panduan backend](../api/README.md))

### 2. Instalasi Dependensi
```bash
# Dari direktori apps/web
npm install
```

### 3. Variabel Lingkungan (`.env.local`)
Salin `.env.example` menjadi `.env.local` di dalam direktori `apps/web/`:

```env
# Backend API URL (untuk pemanggilan server-side pada Server Components & Route Handlers)
API_URL=http://localhost:3001

# Public Backend API URL (fallback / client-side reference)
NEXT_PUBLIC_API_URL=http://localhost:3001
```

| Variabel | Wajib | Default Fallback | Deskripsi |
| :--- | :---: | :--- | :--- |
| `API_URL` | Disarankan | `http://localhost:3001` | Alamat server backend ElysiaJS untuk panggilan *server-side* (SSR & BFF Route Handlers). |
| `NEXT_PUBLIC_API_URL` | Disarankan | `http://localhost:3001` | Alamat fallback/publik API apabila `API_URL` tidak diset. |

---

## 🏃 Menjalankan Server, Build & Pemeriksaan

### Mode Pengembangan (*Development*)
```bash
# Menjalankan Next.js dev server pada 0.0.0.0:3000 (mendukung akses LAN/perangkat mobile)
npm run dev
```
Server akan berjalan di `http://localhost:3000`. Konfigurasi `allowedDevOrigins` di [`next.config.ts`](./next.config.ts) sudah mengizinkan akses dari alamat IP jaringan lokal (`192.168.*`, `10.*`, `*.local`).

### Mode Produksi & Validasi Kode
```bash
# Validasi tipe TypeScript tanpa output file
npm run typecheck

# Pemeriksaan linter ESLint
npm run lint

# Build aplikasi untuk produksi
npm run build

# Menjalankan hasil build produksi
npm run start
```

---

## 📂 Struktur Direktori

```text
apps/web/
├── package.json                       # Dependensi Next.js 16, React 19, Tailwind v4, Lucide Icons
├── next.config.ts                     # Konfigurasi Turbopack CSS & allowedDevOrigins
├── .env.example                       # Template variabel lingkungan frontend
├── README.md                          # Dokumentasi frontend Holidayku
├── DARK_MODE_BILINGUAL_REPORT.md      # Laporan audit kontras dark mode & cakupan bilingual
├── app/
│   ├── layout.tsx                     # Root Server Layout (Manrope font, Providers wrapper)
│   ├── globals.css                    # Design tokens, Tailwind CSS v4 (@custom-variant dark), adapter tema gelap
│   ├── page.tsx                       # Landing Page utama (/)
│   ├── login/page.tsx                 # Halaman Login (/login) + Quick Demo Credentials
│   ├── register/page.tsx              # Halaman Registrasi (/register)
│   ├── member-trip/[code]/page.tsx    # Portal Anggota Tamu berbasis Trip/Member Code
│   ├── dashboard/                     # Area Admin Trip & Pengguna Terdaftar (/dashboard/*)
│   │   ├── layout.tsx                 # Server Guard (wajib login, non-app_admin) + DashboardShell
│   │   ├── page.tsx                   # Ringkasan trip aktif & panduan alur liburan
│   │   ├── create-trip/page.tsx       # Wizard pembuatan Solo/Group Trip + LocationAutocomplete
│   │   ├── manage-trips/page.tsx      # Daftar, filter, pengalihan trip aktif, edit & hapus trip
│   │   ├── itinerary/page.tsx         # Penyusun jadwal aktivitas harian multi-hari
│   │   ├── transportation/page.tsx    # Manajemen tiket & moda transportasi
│   │   ├── budget/page.tsx            # Perencanaan anggaran per kategori & pencatatan pengeluaran
│   │   ├── checklist/page.tsx         # Checklist barang bawaan rombongan & progres individu
│   │   └── profile/page.tsx           # Profil pengguna, avatar, password, preferensi tema & bahasa
│   ├── admin/                         # Area Super Admin Aplikasi Global (/admin/*)
│   │   ├── layout.tsx                 # Server Guard (khusus role app_admin) + AdminShell
│   │   ├── page.tsx                   # Dashboard Overview metrik global platform
│   │   ├── users/page.tsx             # Manajemen pengguna, blokir & buka blokir akun
│   │   ├── master-data/page.tsx       # CRUD Master Kategori Anggaran & Tipe Transportasi
│   │   ├── trips/page.tsx             # Monitoring seluruh perjalanan (read-only)
│   │   ├── trips/[id]/page.tsx        # Detail pemantauan trip spesifik
│   │   ├── activity-logs/page.tsx     # Jejak audit aktivitas sistem
│   │   ├── settings/page.tsx          # Pengaturan kuota & parameter global platform
│   │   └── profile/page.tsx           # Profil Super Admin & preferensi tema/bahasa
│   ├── uploads/avatars/[filename]/    # Route proxy gambar avatar dari backend API
│   └── api/                           # BFF Proxy Route Handlers (/api/*)
├── components/
│   ├── providers.tsx                  # Client wrapper (ThemeProvider, LocaleProvider, ToastProvider + anti-FOUC script)
│   ├── Navbar.tsx & LandingPage.tsx   # Komponen Landing Page & section modular
│   ├── admin/AdminShell.tsx           # Shell sidebar & header khusus Super Admin
│   ├── dashboard/DashboardShell.tsx   # Shell sidebar & header khusus Dashboard Trip
│   ├── shared/
│   │   ├── ThemeSwitcher.tsx          # Pemilih tema Light / Dark / System
│   │   └── LanguageSwitcher.tsx       # Pengalih bahasa Indonesia (ID) / English (EN)
│   └── ui/LocationAutocomplete.tsx    # Komponen autocomplete lokasi terhubung ke /api/locations/search
├── context/
│   ├── ThemeContext.tsx               # State tema global & listener prefers-color-scheme
│   ├── LocaleContext.tsx              # State bahasa global, t(), formatCurrency(), formatDate()
│   └── ToastContext.tsx               # Notifikasi toast global
└── lib/
    ├── auth.ts                        # Helper autentikasi, session verification, & manajemen profil
    ├── i18n.ts                        # Kamus terjemahan ID/EN lengkap & formatter mata uang/tanggal
    ├── locations.ts                   # Helper mapping GeoJSON Photon & ranking prioritas Indonesia
    ├── trips.ts, members.ts           # Helper integrasi backend untuk trips & portal anggota
    ├── itineraries.ts, budget.ts      # Helper integrasi jadwal & anggaran
    ├── transportations.ts             # Helper integrasi transportasi
    ├── checklists.ts                  # Helper integrasi checklist
    └── admin-api.ts, admin-server.ts  # Helper integrasi client & server untuk panel Super Admin
```

---

## 1. Arsitektur Frontend & BFF Proxy

### 1.1 Pola BFF (*Backend-for-Frontend*)
Komponen *client* di browser **tidak mengirim token autentikasi secara langsung dari `localStorage`**. Sebagai gantinya, Next.js Route Handlers di [`app/api/*`](./app/api) bertindak sebagai lapisan BFF proxy:
1. Browser memanggil endpoint lokal di origin yang sama (`/api/...`).
2. Route Handler membaca cookie HTTP-only (`holidayku_session` atau `holidayku_member_session`) dari server request.
3. Route Handler meneruskan request ke server backend ElysiaJS (`API_URL`, default `http://localhost:3001`) dengan menyisipkan header `Authorization: Bearer <token>` atau `X-Member-Token: <token>`.
4. Header `Cache-Control: no-store` diterapkan pada rute sensitif agar status sesi selalu tervalidasi.

### 1.2 Proxy Layanan Pendukung
- **Geocoding Proxy (`GET /api/locations/search`):** Mengambil saran lokasi dari Photon/OpenStreetMap (`https://photon.komoot.io/api`, timeout 5 detik, minimal 3 karakter, maksimal 150 karakter), melakukan deduplikasi, lalu mengurutkan hasil dengan prioritas wilayah Indonesia terlebih dahulu ([`lib/locations.ts`](./lib/locations.ts)).
- **Avatar Media Proxy (`GET /uploads/avatars/[filename]`):** Mengambil file gambar profil dari backend `GET /uploads/avatars/:filename` dengan caching publik 24 jam (`max-age=86400`).

### 1.3 Styling & Kompilasi CSS
- Menggunakan **Tailwind CSS v4** dengan loader `@tailwindcss/turbopack` pada [`next.config.ts`](./next.config.ts).
- Design tokens dan adapter warna tema gelap didefinisikan secara terpusat di [`app/globals.css`](./app/globals.css).

---

## 2. Autentikasi, Sesi & Route Guard (RBAC)

### 2.1 Manajemen Cookie Sesi
| Cookie | Peruntukan | Atribut Keamanan | Masa Berlaku |
| :--- | :--- | :--- | :---: |
| `holidayku_session` | Akun Pengguna (`user`) & Super Admin (`app_admin`) | `httpOnly: true`, `sameSite: "lax"`, `secure` (prod), `path: "/"` | 7 hari |
| `holidayku_member_session` | Peserta / Tamu via Kode Akses (`/member-trip/[code]`) | `httpOnly: true`, `sameSite: "lax"`, `secure` (prod), `path: "/"` | 7 hari |

### 2.2 Server-Side Route Guards
Validasi otorisasi dilakukan di *Server Component Layout* menggunakan `getCurrentUser()` (di-memoize per-request via `React.cache`):
- **Area Dashboard ([`app/dashboard/layout.tsx`](./app/dashboard/layout.tsx)):**
  - Belum login (`!user`) → redirect ke `/login?session_cleared=1`.
  - Role `app_admin` → otomatis diarahkan ke `/admin`.
- **Area Super Admin ([`app/admin/layout.tsx`](./app/admin/layout.tsx)):**
  - Belum login (`!user`) → redirect ke `/login?session_cleared=1`.
  - Role bukan `app_admin` → otomatis diarahkan ke `/dashboard`.

### 2.3 Akun Demo Development (`/login`)
Halaman `/login` menyediakan tombol cepat (*1-click fill & copy*) untuk pengujian lokal:

| Tipe Akun | Email | Kata Sandi | Role | Redirect Tujuan |
| :--- | :--- | :--- | :---: | :--- |
| **Akun Trip (User)** | `admin@holidayku.dev` | `admin123456` | `user` | `/dashboard` |
| **Akun Admin Aplikasi** | `appadmin@holidayku.dev` | `Admin@12345` | `app_admin` | `/admin` |

---

## 3. Tema Global (Dark Mode) & Bilingual (`i18n`)

Arsitektur tema dan bahasa dikelola secara terpusat di [`components/providers.tsx`](./components/providers.tsx):

- **Zero-FOUC Initialization:** Menggunakan hook `useServerInsertedHTML` untuk menyisipkan skrip sinkron sebelum *first paint* DOM guna membaca `localStorage` (`holidayku_theme` dan `holidayku_locale`) serta menetapkan class `.dark`, `data-theme`, `colorScheme`, dan atribut `lang`.
- **ThemeContext ([`context/ThemeContext.tsx`](./context/ThemeContext.tsx)):**
  - Mendukung 3 mode: `light`, `dark`, dan `system` (reaktif terhadap perubahan tema OS melalui `matchMedia("(prefers-color-scheme: dark)")`).
  - Terintegrasi dengan `@custom-variant dark (&:where(.dark, .dark *));` pada Tailwind CSS v4.
- **LocaleContext ([`context/LocaleContext.tsx`](./context/LocaleContext.tsx)) & Kamus ([`lib/i18n.ts`](./lib/i18n.ts)):**
  - Mendukung Bahasa Indonesia (`id`, default) dan English (`en`) secara instan tanpa *reload* halaman.
  - Menyediakan helper `t(path, fallback)`, objek kamus `dict`, serta formatter `formatCurrency()` (IDR) dan `formatDate()` yang mengikuti locale aktif.

> Lihat [`DARK_MODE_BILINGUAL_REPORT.md`](./DARK_MODE_BILINGUAL_REPORT.md) untuk rincian pemetaan warna tipografi dark mode dan cakupan komponen.

---

## 4. Peta Halaman & Rute Aplikasi

### 4.1 Halaman Publik, Autentikasi & Portal Anggota
| Rute | Deskripsi | Akses |
| :--- | :--- | :--- |
| `/` | Landing page interaktif, pengenalan fitur, cara kerja, dan input akses cepat kode trip | Public |
| `/login` | Form login pengguna/admin dengan demo credentials dan redirect berbasis role | Public |
| `/register` | Form pendaftaran akun baru (`user`) dengan indikator kekuatan kata sandi | Public |
| `/member-trip/[code]` | Portal perjalanan anggota (tab *Overview*, *Checklists*, *Budget*, *Expenses*) | Member Code / User |

### 4.2 Dashboard Admin Trip (`/dashboard/*`)
| Rute | Deskripsi |
| :--- | :--- |
| `/dashboard` | Ringkasan perjalanan, jumlah trip, kartu perjalanan terkini, dan panduan langkah liburan |
| `/dashboard/create-trip` | Wizard pembuatan trip (*Solo* atau *Group*), autocomplete destinasi, dan input anggota awal |
| `/dashboard/manage-trips` | Pengelolaan daftar trip, pencarian/filter status, *Trip Switcher*, edit, dan hapus trip |
| `/dashboard/itinerary` | Jadwal aktivitas harian multi-hari beserta lokasi, waktu, estimasi biaya, dan status |
| `/dashboard/transportation` | Pengelolaan tiket & armada transportasi (kode booking, jadwal berangkat/tiba, kursi/gate) |
| `/dashboard/budget` | Ringkasan anggaran vs pengeluaran riil, kategori budget, pembayar (*payer*), dan patungan |
| `/dashboard/checklist` | Daftar barang bawaan bersama dengan pelacakan status selesai individual |
| `/dashboard/profile` | Edit nama, upload/hapus avatar, ubah password, serta preferensi tema & bahasa |

### 4.3 Panel Admin Aplikasi Global (`/admin/*`)
| Rute | Deskripsi |
| :--- | :--- |
| `/admin` | Dashboard overview metrik platform (total user, trip, pertumbuhan, status sistem) |
| `/admin/users` | Daftar pengguna terdaftar, filter status/role, detail akun, blokir & buka blokir akun |
| `/admin/master-data` | Pengelolaan CRUD data master kategori anggaran dan tipe transportasi global |
| `/admin/trips` | Monitoring seluruh perjalanan di ekosistem secara *read-only* |
| `/admin/trips/[id]` | Detail lengkap pemantauan satu perjalanan (anggota, itinerary, anggaran, transportasi) |
| `/admin/activity-logs` | Jejak audit (*audit trail*) aktivitas autentikasi, trip, blokir akun, dan perubahan sistem |
| `/admin/settings` | Konfigurasi parameter aplikasi global (batas kuota trip/item & pengaturan sistem) |
| `/admin/profile` | Profil akun Super Admin beserta pengaturan tampilan tema dan bahasa |

---

## 5. Ringkasan Matriks BFF API Routes (`/api/*`)

Seluruh endpoint di bawah ini berada di [`apps/web/app/`](./app) dan meneruskan request ke backend API (`apps/api`) kecuali ditandai lain:

| Kategori | Route Path | Method | Fungsi / Target |
| :--- | :--- | :---: | :--- |
| **Auth** | `/api/auth/register` | `POST` | Registrasi akun baru (`POST /auth/register`) |
| **Auth** | `/api/auth/login` | `POST` | Login & set cookie `holidayku_session` (`POST /auth/login`) |
| **Auth** | `/api/auth/me` | `GET` | Verifikasi sesi aktif pengguna (`GET /auth/me`) |
| **Auth** | `/api/auth/logout` | `POST` | Hapus sesi backend & bersihkan cookie (`POST /auth/logout`) |
| **Users** | `/api/users/me` | `GET`, `PATCH` | Ambil & perbarui profil pengguna aktif (`/users/me`) |
| **Users** | `/api/users/me/avatar` | `POST`, `DELETE` | Upload (`multipart/form-data`) & hapus avatar (`/users/me/avatar`) |
| **Users** | `/api/users/me/password` | `PATCH` | Ubah kata sandi akun aktif (`/users/me/password`) |
| **Media** | `/uploads/avatars/[filename]` | `GET` | Proxy file gambar avatar dari backend (`/uploads/avatars/:filename`) |
| **Locations** | `/api/locations/search` | `GET` | Proxy autocomplete lokasi ke Photon/OSM dengan ranking Indonesia-first |
| **Master** | `/api/master/budget-categories` | `GET` | Daftar kategori anggaran aktif (`/master/budget-categories`) |
| **Master** | `/api/master/transportation-types` | `GET` | Daftar tipe transportasi aktif (`/master/transportation-types`) |
| **Trips** | `/api/trips` | `GET`, `POST` | Daftar trip milik pengguna & buat trip baru (`/trips`) |
| **Trips** | `/api/trips/[id]` | `GET`, `PATCH`, `DELETE` | Detail, ubah, dan hapus trip (`/trips/:id`) |
| **Members** | `/api/trips/[id]/members` | `GET`, `POST` | Daftar & tambah anggota rombongan (`/trips/:id/members`) |
| **Members** | `/api/trips/[id]/members/[memberId]` | `PATCH`, `DELETE` | Ubah & hapus anggota rombongan (`/trips/:id/members/:memberId`) |
| **Itineraries** | `/api/trips/[id]/itineraries` | `GET`, `POST` | Daftar & tambah agenda perjalanan (`/trips/:id/itineraries`) |
| **Itineraries** | `/api/trips/[id]/itineraries/[itineraryId]` | `GET`, `PATCH`, `DELETE` | Detail, ubah, dan hapus agenda (`/trips/:id/itineraries/:id`) |
| **Transport** | `/api/trips/[id]/transportations` | `GET`, `POST` | Daftar & tambah transportasi trip (`/trips/:id/transportations`) |
| **Transport** | `/api/trips/[id]/transportations/[transportationId]` | `GET`, `PATCH`, `DELETE` | Detail, ubah, dan hapus transportasi (`/trips/:id/transportations/:id`) |
| **Budgets** | `/api/trips/[id]/budget-categories` | `GET`, `POST` | Daftar & tambah kategori anggaran trip (`/trips/:id/budget-categories`) |
| **Budgets** | `/api/trips/[id]/budget-categories/[categoryId]` | `PATCH`, `DELETE` | Ubah & hapus kategori anggaran trip (`/trips/:id/budget-categories/:id`) |
| **Budgets** | `/api/trips/[id]/budget-summary` | `GET` | Ringkasan kalkulasi anggaran & pengeluaran (`/trips/:id/budget-summary`) |
| **Expenses** | `/api/trips/[id]/expenses` | `GET`, `POST` | Daftar & catat pengeluaran trip (`/trips/:id/expenses`) |
| **Expenses** | `/api/trips/[id]/expenses/[expenseId]` | `PATCH`, `DELETE` | Ubah & hapus pengeluaran trip (`/trips/:id/expenses/:id`) |
| **Checklists** | `/api/trips/[id]/checklists` | `GET`, `POST` | Daftar & tambah item checklist (`/trips/:id/checklists`) |
| **Checklists** | `/api/trips/[id]/checklists/[checklistId]` | `PATCH`, `DELETE` | Ubah/toggle & hapus item checklist (`/trips/:id/checklists/:id`) |
| **Member Portal** | `/api/member/auth` | `POST` | Autentikasi kode akses & set `holidayku_member_session` (`/member/auth`) |
| **Member Portal** | `/api/member/trip` | `GET` | Ambil detail perjalanan peserta via token anggota (`/member/trip`) |
| **Member Portal** | `/api/member/checklists` | `GET`, `POST` | Ambil checklist & tambah item pribadi peserta (`/member/checklists`) |
| **Member Portal** | `/api/member/checklists/[checklistId]` | `PATCH`, `DELETE` | Toggle/ubah & hapus checklist peserta (`/member/checklists/:id`) |
| **Member Portal** | `/api/member/expenses` | `GET`, `POST` | Daftar & catat pengeluaran pribadi peserta (`/member/expenses`) |
| **Member Portal** | `/api/member/expenses/[expenseId]` | `PATCH`, `DELETE` | Ubah & hapus pengeluaran pribadi peserta (`/member/expenses/:id`) |
| **Member Portal** | `/api/member/logout` | `POST` | Logout portal anggota & hapus cookie member (`/member/logout`) |
| **Admin** | `/api/admin/overview` | `GET` | Ringkasan statistik global platform (`/admin/overview`) |
| **Admin** | `/api/admin/users` | `GET` | Daftar seluruh pengguna platform (`/admin/users`) |
| **Admin** | `/api/admin/users/[id]/block` | `POST` | Blokir akun pengguna (`/admin/users/:id/block`) |
| **Admin** | `/api/admin/users/[id]/unblock` | `POST` | Buka blokir akun pengguna (`/admin/users/:id/unblock`) |
| **Admin** | `/api/admin/trips` | `GET` | Daftar seluruh trip platform read-only (`/admin/trips`) |
| **Admin** | `/api/admin/trips/[id]` | `GET` | Detail trip global read-only (`/admin/trips/:id`) |
| **Admin** | `/api/admin/master/budget-categories` | `GET`, `POST` | Ambil & tambah master kategori anggaran (`/admin/master/budget-categories`) |
| **Admin** | `/api/admin/master/budget-categories/[id]` | `PUT`, `DELETE` | Ubah & hapus master kategori anggaran (`/admin/master/budget-categories/:id`) |
| **Admin** | `/api/admin/master/transportation-types` | `GET`, `POST` | Ambil & tambah master tipe transportasi (`/admin/master/transportation-types`) |
| **Admin** | `/api/admin/master/transportation-types/[id]` | `PUT`, `DELETE` | Ubah & hapus master tipe transportasi (`/admin/master/transportation-types/:id`) |
| **Admin** | `/api/admin/settings` | `GET`, `PUT` | Ambil & perbarui pengaturan global aplikasi (`/admin/settings`) |
| **Admin** | `/api/admin/activity-logs` | `GET` | Daftar log aktivitas & audit trail (`/admin/activity-logs`) |
