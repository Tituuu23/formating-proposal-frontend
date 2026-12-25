# Penjelasan Singkat JWT Auth & Keamanan Dasar — ProkerFlow (Pekan 11)

**Repository:** `https://github.com/Tituuu23/formating-proposal-frontend`  
**Stack:** React + Vite (Frontend) · NestJS 12 MVC (Backend) · PostgreSQL 18 + Prisma ORM (Database)

---

## 1. Implementasi JWT Authentication & Password Hashing (`bcrypt`)

- **Model Pengguna & Migrasi (`backend/prisma/schema.prisma`)**: Entitas `User` dipetakan ke tabel `public.users` dengan email unik (`@unique`) dan kolom `password_hash` (`VARCHAR(255)`). Password mentah (plaintext) tidak pernah disimpan di basis data.
- **Registrasi & Login (`backend/src/auth/auth.service.ts` & `auth.controller.ts`)**:
  - `POST /auth/register`: memvalidasi input via `RegisterDto` (minimal password 8 karakter, maksimal 72 karakter sesuai batas aman bcrypt), melakukan hashing password dengan `bcrypt.hash(password, 12)` (salt cost 12, menghasilkan prefix `$2b$12$...`), lalu menyimpan hash ke PostgreSQL dan langsung menerbitkan JWT. Field `passwordHash` selalu dikecualikan dari `select` respons API.
  - `POST /auth/login`: mencari user berdasarkan email yang dinormalisasi (`trim().toLowerCase()`), memverifikasi password memakai `bcrypt.compare()`, dan menandatangani token JWT (`sub`, `email`, `name`, `organization`) melalui `JwtService.signAsync()`. Jika email tidak ditemukan, aplikasi tetap menjalankan perbandingan dummy bcrypt dan mengembalikan pesan generik (`Email atau password tidak valid`) untuk mencegah *account enumeration*.
- **Konfigurasi Secret (`backend/src/auth/auth.module.ts`)**: `JwtModule.registerAsync()` membaca `JWT_SECRET` dan `JWT_EXPIRES_IN` dari environment (`backend/.env` yang diabaikan oleh `.gitignore`) serta menerapkan *fail-closed* (server menolak menyala jika `JWT_SECRET` kosong atau kurang dari 16 karakter).
- **Proteksi Endpoint Privat (`backend/src/auth/jwt-auth.guard.ts`)**: `JwtAuthGuard` mengekstrak header `Authorization: Bearer <token>`, memverifikasi tanda tangan dan masa berlaku token dengan `jwtService.verifyAsync()`, lalu menempelkan payload ke `request.user`. Guard dipasang dengan `@UseGuards(JwtAuthGuard)` pada `ProposalsController`, `ProposalsStatsController`, dan `GET /auth/me`. Request tanpa token atau dengan token tidak valid otomatis ditolak dengan **HTTP 401 Unauthorized**.
- **Integrasi Frontend (`frontend/src/services/proposalsApi.js`, `AuthPanel.jsx`, `App.jsx`)**: Setelah login/registrasi berhasil, `accessToken` disimpan untuk sesi browser dan otomatis dilampirkan pada header `Authorization: Bearer <token>` di setiap request CRUD (`/proposals`, `/proposals/:id`, `/auth/me`). Jika backend mengembalikan `401`, sesi dibersihkan dan pengguna diarahkan kembali ke halaman login.

---

## 2. Implementasi Keamanan Dasar Tambahan

- **Security Headers dengan Helmet (`backend/src/main.ts`)**: Middleware `helmet()` dipasang secara global pada Express/NestJS untuk menyertakan header perlindungan HTTP (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`, `Strict-Transport-Security`) sekaligus menyembunyikan header `X-Powered-By`.
- **Rate Limiting (`backend/src/app.module.ts` & `auth.controller.ts`)**: `ThrottlerModule` + `APP_GUARD` (`ThrottlerGuard`) membatasi permintaan global (`60 req / 60 detik`), sementara endpoint sensitif `POST /auth/login` dibatasi ketat melalui `@Throttle({ default: { limit: 3, ttl: 60_000 } })` (maksimal 3 percobaan per menit per IP; percobaan ke-4 langsung ditolak dengan **HTTP 429 Too Many Requests**) untuk meredam serangan *brute-force*.
- **Validasi Input Ketat (`backend/src/main.ts`)**: `ValidationPipe` global dengan `whitelist: true` dan `forbidNonWhitelisted: true` menolak properti tak dikenal dan memastikan tipe data DTO valid sebelum masuk ke service.

---

## 3. Mitigasi Ancaman Web (SQL Injection, XSS, & CSRF)

1. **Mitigasi SQL Injection**: Seluruh akses ke PostgreSQL pada `ProposalsService` dan `AuthService` menggunakan **Prisma Client** (`findUnique`, `findFirst`, `findMany`, `create`, `update`, `delete`) yang secara otomatis membentuk *parameterized queries* (*prepared statements*) tanpa konkatenasi string SQL mentah. Input user diperlakukan murni sebagai nilai parameter, bukan bagian dari perintah SQL.
2. **Mitigasi XSS (Cross-Site Scripting)**: Frontend React merender seluruh data proposal dan profil user sebagai teks JSX biasa yang di-escape otomatis oleh React (tanpa `dangerouslySetInnerHTML`), diperkuat oleh header `Content-Security-Policy` dan `X-Content-Type-Options: nosniff` dari Helmet serta validasi tipe/panjang input oleh `class-validator`.
3. **Mitigasi CSRF (Cross-Site Request Forgery)**: Autentikasi tidak bergantung pada cookie otomatis browser (*ambient credentials*), melainkan memakai token eksplisit pada header `Authorization: Bearer <token>` yang tidak dapat dikirimkan lintas-situs oleh form HTML biasa, ditambah konfigurasi CORS allowlist (`CORS_ORIGIN`) di `backend/src/main.ts`.
