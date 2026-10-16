-- Holidayku — Seed Admin User
-- Jalankan script ini di psql atau pgAdmin untuk membuat akun admin awal.
-- Password di-hash menggunakan bcrypt (cost factor 12).
--
-- Cara pakai:
--   1. Generate bcrypt hash dari password pilihan kamu:
--      Gunakan tool: https://bcrypt-generator.com/ (cost 12)
--      Atau jalankan: node -e "const b=require('bcryptjs');b.hash('password_kamu',12).then(console.log)"
--   2. Ganti <BCRYPT_HASH_DI_SINI> di bawah dengan hash yang dihasilkan.
--   3. Jalankan query ini pada database db_holidayku.
--
-- JANGAN commit file ini setelah diisi dengan hash asli.

INSERT INTO users (name, email, password, created_at, updated_at)
VALUES (
  'Admin Holidayku',
  'admin@holidayku.dev',
  '<BCRYPT_HASH_DI_SINI>',
  NOW(),
  NOW()
)
ON CONFLICT (email) DO NOTHING;

-- Verifikasi:
-- SELECT id, name, email, created_at FROM users WHERE email = 'admin@holidayku.dev';
