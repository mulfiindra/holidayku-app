# Holidayku — Global Dark Mode & Bilingual Support Implementation Report

**Tanggal Eksekusi:** 9 November 2026  
**Status Implementasi:** **PASSED / SUKSES**  
**Cakupan:** `apps/web` (Next.js 16.4.1, React 19, Tailwind CSS 4)

---

## 1. Ringkasan Eksekutif

Fitur **Global Dark Mode** (Light, Dark, System) dan **Global Bilingual Support** (Bahasa Indonesia & English) telah berhasil diimplementasikan secara terpusat, konsisten, dan terintegrasi di seluruh halaman aplikasi Holidayku (`mulfiindra/holidayku-app`).

### Pencapaian Utama:
- **Universal Provider Architecture:** Mengintegrasikan `ThemeProvider`, `LocaleProvider`, dan `ToastProvider` dalam satu wrapper client-side `<Providers>` di root layout tanpa mengubah root layout sebagai Server Component.
- **Zero FOUC (Anti Flash of Unstyled Content):** Menyematkan inline script di `<head>` root layout yang mengeksekusi sinkronisasi tema (`.dark` class, `data-theme`, `colorScheme`) dan atribut `lang` sebelum first paint DOM, mencegah kedipan warna putih atau hydration mismatch pada Next.js.
- **Tailwind CSS 4 Compatibility:** Menggunakan direktif `@custom-variant dark (&:where(.dark, .dark *));` dan sistem design token CSS variables pada `apps/web/app/globals.css`.
- **Reactive System Mode:** Memanfaatkan event listener `window.matchMedia("(prefers-color-scheme: dark)")` sehingga tampilan aplikasi otomatis berubah saat pengguna mengganti mode tema sistem operasi.
- **Instant Language Switching:** Pergantian antara Bahasa Indonesia (`id` - default) dan English (`en`) berlangsung seketika tanpa reload halaman, dengan kamus terstruktur dan fallback otomatis ke bahasa Indonesia jika ada frasa yang belum diterjemahkan.
- **Full Scope Coverage:** Seluruh halaman (Landing Page, Login, Register, Dashboard, Manage Trips, Create Trip, Profile, Admin Panel, Admin Settings, dan Member Portal) telah mendukung switchers dan tampilan tema gelap.

---

## 2. Struktur Modul & Berkas Baru

| Berkas | Peran / Fungsi |
|---|---|
| `apps/web/context/ThemeContext.tsx` | Global theme state (`light`, `dark`, `system`), persistensi `localStorage` (`holidayku_theme`), listener OS reactive `matchMedia`, sinkronisasi `.dark` class & `color-scheme`. |
| `apps/web/context/LocaleContext.tsx` | Global locale state (`id`, `en`), persistensi `localStorage` (`holidayku_locale`), sinkronisasi `document.documentElement.lang`, helper `t()`, formatter `formatCurrency` & `formatDate`. |
| `apps/web/components/providers.tsx` | Client provider tree yang membungkus `ThemeProvider`, `LocaleProvider`, dan `ToastProvider`. |
| `apps/web/components/shared/ThemeSwitcher.tsx` | Komponen interaktif pemilih tema (Sun, Moon, Monitor) dalam varian dropdown dan compact toggle dengan aksesibilitas keyboard (ARIA). |
| `apps/web/components/shared/LanguageSwitcher.tsx` | Komponen tombol switch bahasa (ID \| EN) yang terintegrasi langsung dengan `useLocale()`. |
| `apps/web/lib/i18n.ts` | Kamus bilingual komprehensif, tipe `TranslationDict`, utility formatting mata uang Rupiah dan tanggal internasional/Indonesia. |

---

## 3. Berkas yang Diperbarui

### 1. Root Configuration & Global Style
- `apps/web/app/globals.css`:
  - Menambahkan `@custom-variant dark (&:where(.dark, .dark *));`.
  - Menambahkan design token `.dark` (`--color-white: #111827;`, `--color-text: #F9FAFB;`, dll.).
  - Menambahkan palette adapter komprehensif untuk background neutral (`bg-[#F9FAFB]`, `bg-[#FDFBF9]`, `bg-white`), border, dan text dark mode.
- `apps/web/app/layout.tsx`:
  - Tetap sebagai **Server Component**.
  - Menambahkan `suppressHydrationWarning` pada tag `<html>`.
  - Menambahkan inline `<script>` di `<head>` untuk mencegah flash (FOUC) saat inisialisasi awal.
  - Membungkus `{children}` dengan `<Providers>`.
- `apps/web/context/ToastContext.tsx`:
  - Menambahkan styling dark mode (`dark:bg-gray-800`, `dark:border-gray-700`, `dark:text-gray-200`) pada `ToastCard`.

### 2. Public & Auth Pages
- `apps/web/components/Navbar.tsx`:
  - Terhubung dengan `useLocale()` dan `useTheme()`.
  - Menyematkan `LanguageSwitcher` dan `ThemeSwitcher` pada desktop navbar dan mobile drawer.
  - Styling dark mode (`dark:bg-gray-900/95`, `dark:border-gray-800`, `dark:text-white`).
- `apps/web/components/LandingPage.tsx` & Section Components (`HeroSection`, `FeaturesSection`, `HowItWorksSection`, `ExploreTripSection`, `FinalCTASection`, `Footer`):
  - Menggantikan state lokal dengan konteks global `useLocale()`.
  - Menambahkan kelas dark mode untuk headings, badges, kartu fitur, input kode tiket, dan footer copyright.
- `apps/web/app/login/page.tsx`:
  - Menggantikan kamus dan state lokal dengan `useLocale()`.
  - Menyematkan `LanguageSwitcher` dan `ThemeSwitcher` di header atas.
  - Penyesuaian tema gelap pada kartu login, input email/password, alerts, dan kotak demo credentials.
- `apps/web/app/register/page.tsx`:
  - Menggantikan kamus dan state lokal dengan `useLocale()`.
  - Menyematkan `LanguageSwitcher` dan `ThemeSwitcher` di header atas.
  - Penyesuaian tema gelap pada form registrasi dan status feedback.

### 3. Application Shells & Dashboard Pages
- `apps/web/components/dashboard/DashboardShell.tsx`:
  - Seluruh item navigasi (`Dashboard`, `Create Your Trip`, `Manage Trip`, `Itinerary`, `Transportation`, `Budget`, `Checklist`, `Profil Saya`) kini dinamis mengikuti bahasa aktif.
  - Menyematkan `LanguageSwitcher` dan `ThemeSwitcher` di desktop header dan mobile drawer.
  - Sidebar, header, active/inactive nav links, dan user menu kini mendukung dark mode (`dark:bg-gray-900`, `dark:border-gray-800`, `dark:text-white`).
- `apps/web/app/dashboard/page.tsx`:
  - Summary cards, banner selamat datang, quick roadmap guide, dan kartu recent trips mendukung tema gelap.
- `apps/web/app/dashboard/create-trip/page.tsx`:
  - Form pembuatan trip, pilihan jenis perjalanan Solo/Group, input tanggal, dan list anggota mendukung tema gelap.
- `apps/web/app/dashboard/profile/page.tsx`:
  - Kartu profil akun, form edit nama, dan ubah password mendukung tema gelap.
  - Menambahkan section baru **"Preferensi Tampilan & Bahasa"** dengan pemilih tema dan bahasa.

### 4. Admin Shell & Pages
- `apps/web/components/admin/AdminShell.tsx`:
  - Seluruh navigasi admin (`Dashboard Overview`, `Manajemen Pengguna`, `Data Master`, `Monitoring Trip`, `Log Aktivitas`, `Pengaturan Aplikasi`, `Profil Saya`) dinamis mengikuti bahasa aktif.
  - Menyematkan `LanguageSwitcher` dan `ThemeSwitcher` pada header dan drawer navigasi mobile.
  - Dark mode styling pada sidebar, header, active/inactive links, dan admin dropdown.
- `apps/web/app/admin/profile/page.tsx` & `apps/web/app/admin/settings/page.tsx`:
  - Menambahkan kartu **"Preferensi Tampilan & Bahasa"**.
  - Styling dark mode pada pengaturan batas kuota sistem dan keamanan akun.

### 5. Member Portal
- `apps/web/app/member-trip/[code]/page.tsx`:
  - Menyematkan `LanguageSwitcher` dan `ThemeSwitcher` pada header portal perjalanan.
  - Banner personal greeting, tab navigasi agenda/checklist/budget/pengeluaran, dan badge perjalanan mendukung tema gelap.
  - Sinkronisasi formatter tanggal dan mata uang menggunakan locale aktif.

---

## 4. Penyesuaian Tipografi & Kontras Font Dark Mode (Cross-Check & Normalization)

Berdasarkan audit menyeluruh terhadap kelas warna teks pada seluruh komponen frontend (`apps/web`), dilakukan normalisasi kontras tipografi agar seluruh teks yang semula berwarna hitam/gelap pada light mode dapat terbaca dengan nyaman, ergonomis, dan tidak melelahkan mata saat dark mode aktif.

### Matriks Pemetaan Warna Tipografi:

| Kategori Teks | Kelas Asli (Light Mode) | Warna Dark Mode | Nilai Hex / Karakter |
|---|---|---|---|
| **Primary Headings & Titles** | `text-[#111827]`, `text-[#1F2937]`, `text-slate-900`, `text-slate-800`, `text-gray-900`, `text-gray-800`, `text-zinc-900`, `text-black` | Near-White (Tinggi) | `#F9FAFB` / Sangat jelas dan tajam pada kontainer gelap. |
| **Secondary & Form Labels** | `text-[#374151]`, `text-[#4B5563]`, `text-slate-700`, `text-gray-700` | Light Gray (Semi-Terang) | `#E5E7EB` / Kontras optimal untuk label form & isi tabel. |
| **Descriptions & Metadata** | `text-[#6B7280]`, `text-slate-600`, `text-gray-600` | Soft Slate Gray | `#CBD5E1` / Nyaman dibaca untuk paragraf dan deskripsi panjang. |
| **Muted & Subtext** | `text-[#9CA3AF]`, `text-slate-500`, `text-gray-500`, `text-slate-400`, `text-gray-400` | Slate Muted | `#94A3B8` / Terbaca jelas tanpa silau untuk timestamp & caption. |
| **Badge / Status - Amber** | `text-amber-800`, `text-amber-900`, `text-amber-950` | Soft Pastel Amber | `#FDE68A` (pada background `rgba(120, 53, 15, 0.35)`). |
| **Badge / Status - Blue** | `text-blue-700`, `text-blue-800`, `text-blue-900` | Soft Pastel Blue | `#BFDBFE` (pada background `rgba(30, 58, 138, 0.35)`). |
| **Badge / Status - Green** | `text-[#0D7A5F]`, `text-emerald-700`, `text-emerald-800` | Soft Pastel Emerald | `#A7F3D0` (pada background `rgba(6, 78, 59, 0.35)`). |
| **Badge / Status - Purple** | `text-purple-700`, `text-purple-800` | Soft Pastel Purple | `#E9D5FF` (pada background `rgba(88, 28, 135, 0.35)`). |
| **Badge / Status - Red** | `text-red-700`, `text-red-800`, `text-rose-700` | Soft Pastel Red | `#FECACA` (pada background `rgba(136, 19, 55, 0.35)`). |
| **Badge / Status - Orange** | `text-[#9A3412]`, `text-[#C2410C]`, `text-orange-800` | Soft Pastel Orange | `#FED7AA` (pada background `rgba(67, 20, 7, 0.45)`). |

---

## 5. Hasil Verifikasi Sistem

| Pengujian | Perintah | Hasil | Catatan |
|---|---|:---:|---|
| **TypeScript Check (Web)** | `npm --prefix apps/web run typecheck` | **PASS** | 0 error (`tsc --noEmit` sukses penuh). |
| **Next.js Production Build** | `npm --prefix apps/web run build` | **PASS** | 29/29 route teroptimasi & ter-generate sukses tanpa error. |
| **TypeScript Check (API)** | `bunx tsc --noEmit -p apps/api` | **PASS** | 0 error pada backend ElysiaJS. |
| **Backend Database & Logic** | Read-only inspection | **PASS** | Tidak ada database schema atau backend API contract yang diubah. |

---

## 6. Ringkasan Kunci Preferensi (LocalStorage & Attributes)

- **Theme Storage Key:** `holidayku_theme`
  - Values: `"light"`, `"dark"`, `"system"` (Default: `"system"`)
  - DOM Synchronization: `document.documentElement.classList` (`dark`), `data-theme="dark|light"`, `style.colorScheme = "dark|light"`.
- **Locale Storage Key:** `holidayku_locale`
  - Values: `"id"`, `"en"` (Default: `"id"`)
  - DOM Synchronization: `document.documentElement.setAttribute('lang', locale)`.
