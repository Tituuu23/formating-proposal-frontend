# Laporan & Panduan Deployment Production Pekan 14 — ProkerFlow

**Repository GitHub:** https://github.com/Tituuu23/formating-proposal-frontend  
**Arsitektur Production:** Vercel (Frontend React/Vite) ↔ Render Web Service (Backend NestJS + Prisma + Gemini AI) ↔ Render Managed PostgreSQL / Neon PostgreSQL

---

## 1. Tautan Proyek Aktif (Diisi Setelah Deploy Live)

- **URL Frontend (Vercel):** `https://<nama-project-anda>.vercel.app`
- **URL Backend (Render):** `https://<nama-api-anda>.onrender.com`
- **Health Check Backend + DB:** `https://<nama-api-anda>.onrender.com/health` → `{"status":"ok","database":"connected"}`

### Langkah Cepat Deploy (5 Menit — Free Tier)

#### A. Deploy Backend + Managed PostgreSQL di Render
1. Push commit terbaru ke GitHub (`main`).
2. Masuk ke https://dashboard.render.com → klik **New +** → **Blueprint** → pilih repository `formating-proposal-frontend` *(Render otomatis membaca `render.yaml` di root untuk membuat PostgreSQL `prokerflow-db` + Web Service `prokerflow-api`)*.
   - **Atau manual (New Web Service):**
     - **Root Directory:** `backend`
     - **Build Command:** `npm ci && npm run build:prod`
     - **Start Command:** `npm run start:deploy`
     - **Health Check Path:** `/health`
3. Isi Environment Variables di dashboard Render:
   - `NODE_ENV` = `production`
   - `HOST` = `0.0.0.0`
   - `DATABASE_URL` = *(Internal Database URL dari Render PostgreSQL atau Connection String Neon dengan `?sslmode=require`)*
   - `JWT_SECRET` = *(string acak 64 karakter)*
   - `JWT_EXPIRES_IN` = `1h`
   - `AI_PROVIDER` = `gemini`
   - `AI_MODEL` = `gemini-2.5-flash`
   - `AI_API_KEY` = *(API key Google AI Studio Anda)*
   - `CORS_ORIGIN` = `https://<nama-project-anda>.vercel.app` *(update setelah Vercel jadi)*
   - `APP_URL` = `https://<nama-project-anda>.vercel.app`
4. Setelah status **Live**, buka `https://<nama-api-anda>.onrender.com/health` untuk memastikan `"database": "connected"`.

#### A2. Opsi Deploy Backend di Vercel Serverless + Neon PostgreSQL
Repository ini kini juga mendukung **Backend NestJS langsung di Vercel** melalui `backend/vercel.json`, `backend/api/index.js`, `backend/src/vercel.ts`, `backend/scripts/vercel-build.mjs`, dan `binaryTargets = ["native", "rhel-openssl-3.0.x"]` di `backend/prisma/schema.prisma`:
1. Buat database PostgreSQL gratis di **Neon** (https://neon.tech) atau lewat tab **Vercel → Storage → Neon** dan salin `DATABASE_URL` (dengan `?sslmode=require`).
2. Di project Vercel Backend (`https://formating-proposal-frontend-xo1w.vercel.app`), buka **Settings → General** lalu pastikan **Root Directory** = `backend` (Framework Preset: **Other**).
3. Di **Settings → Environment Variables**, isi:
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = *(connection string PostgreSQL Neon)*
   - `JWT_SECRET` = *(string acak minimal 32 karakter)*
   - `JWT_EXPIRES_IN` = `1h`
   - `AI_PROVIDER` = `gemini`
   - `AI_MODEL` = `gemini-2.5-flash`
   - `AI_API_KEY` = *(API key Gemini Anda)*
   - `CORS_ORIGIN` = `https://<url-frontend-vercel-anda>.vercel.app`
   - `APP_URL` = `https://<url-frontend-vercel-anda>.vercel.app`
4. Push commit terbaru ke GitHub → Vercel otomatis menjalankan `npm run build:vercel` (`prisma generate` → `prisma migrate deploy` → `nest build`) dan mengekspos seluruh route melalui `api/index.js`.
5. Verifikasi `https://<url-backend-vercel-anda>.vercel.app/health` → `{"status":"ok","database":"connected"}`.

#### B. Deploy Frontend di Vercel
1. Masuk ke https://vercel.com/new → import repository `formating-proposal-frontend`.
2. Atur **Root Directory:** `frontend` *(Framework Preset: Vite, otomatis membaca `frontend/vercel.json`)*.
3. Tambahkan Environment Variable di Vercel:
   - `VITE_API_URL` = `https://<nama-api-anda>.onrender.com`
4. Klik **Deploy**. Setelah domain publik Vercel aktif (mis. `https://prokerflow.vercel.app`), salin URL tersebut ke env `CORS_ORIGIN` & `APP_URL` di Render lalu klik **Save Changes** (auto-redeploy).
5. Buka domain publik Vercel → daftar akun baru di tab **Daftar Akun** → uji **Buat Draf dengan AI** → simpan proposal → ambil tangkapan layar aplikasi + tab Network (CORS) untuk PDF final (maksimal 5 halaman).

---

## 2. Audit Konfigurasi (Sebelum vs Sesudah & Analisis Risiko)

Sebelum deployment, seluruh kode di `backend/src/` dan `frontend/src/` diaudit terhadap nilai *hard-coded* yang berbahaya atau berpotensi gagal di production:

### 2.1 Daftar Nilai yang Diaudit & Dipindahkan ke Environment Variable

| # | Lokasi File | Sebelum (Hard-Coded / Rawan) | Sesudah (Environment-Driven) | Risiko Jika Tertinggal di Repo Publik / Production |
| --- | --- | --- | --- | --- |
| 1 | `backend/src/main.ts` | `await app.listen(port);` tanpa `HOST` & tanpa `trust proxy` | `const host = process.env.HOST?.trim() \|\| '0.0.0.0'; await app.listen(port, host);` + `app.set('trust proxy', 1);` | Container cloud menolak traffic reverse proxy (`502`) karena hanya bind loopback; tanpa `trust proxy`, seluruh user di balik proxy berbagi 1 IP sehingga rate limiter memblokir semua user sekaligus. |
| 2 | `backend/src/main.ts` | `origin: resolveAllowedOrigins()` tanpa normalisasi trailing slash | `normalizeOrigin()` menghapus `/` akhir dan mencocokkan allowlist dari `process.env.CORS_ORIGIN` | Satu karakter `/` di akhir `CORS_ORIGIN` pada dashboard hosting menyebabkan seluruh request frontend diblokir CORS error. |
| 3 | `backend/src/ai/ai.service.ts` | `headers['HTTP-Referer'] = 'http://localhost:5173';` | Membaca `process.env.APP_URL` / origin pertama `CORS_ORIGIN` | Header referer production tetap mengirim alamat lokal `localhost` ke provider AI eksternal. |
| 4 | `backend/src/auth/auth.module.ts` & `ai.service.ts` | Potensi secret/API key tersimpan di kode | Seluruh rahasia (`DATABASE_URL`, `JWT_SECRET`, `AI_API_KEY`) dibaca eksklusif dari `process.env` (`backend/.env` di-ignore `.gitignore`, `AuthModule` *fail-closed*) | Jika `JWT_SECRET` bocor di repo publik, penyerang bisa memalsukan token JWT admin; jika `AI_API_KEY` bocor, kuota/tagihan API AI dibajak; jika `DATABASE_URL` bocor, seluruh data `users` dan `proposals` dapat diakses/dihapus pihak luar. |
| 5 | `frontend/src/components/AuthPanel.jsx` | Menampilkan `admin@prokerflow.telkom.ac.id` & `ProkerFlow2026!` secara permanen di UI | Digating dengan `import.meta.env.DEV \|\| import.meta.env.VITE_SHOW_DEMO_HINT === 'true'` | Password default akun admin terkompilasi ke bundle publik `dist/assets/*.js` dan langsung terlihat oleh siapa pun di internet. |
| 6 | `frontend/src/services/proposalsApi.js` | `import.meta.env.VITE_API_URL \|\| 'http://localhost:3001'` tanpa trim `/` | `.trim().replace(/\/+$/, '')` | Trailing slash di `VITE_API_URL` menghasilkan URL `//proposals` yang bisa gagal di proxy/routing ketat. |

### 2.2 Potongan Kode Sebelum vs Sesudah (Contoh Kunci)

**`backend/src/main.ts` (Binding Host, Proxy, & Normalisasi CORS):**
```ts
// SEBELUM
const app = await NestFactory.create(AppModule);
app.enableCors({ origin: resolveAllowedOrigins(), ... });
await app.listen(port);

// SESUDAH
const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.set('trust proxy', 1);
const allowedOrigins = resolveAllowedOrigins(); // trim & hapus trailing slash
app.enableCors({
  origin: (origin, cb) => (!origin || allowedOrigins.includes(normalizeOrigin(origin)))
    ? cb(null, true) : cb(new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS`)),
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
});
const host = process.env.HOST?.trim() || '0.0.0.0';
await app.listen(port, host);
```

**`frontend/src/components/AuthPanel.jsx` (Hapus Kredensial Demo dari Bundle Production):**
```jsx
// SEBELUM (selalu ikut ter-bundle ke dist/assets/*.js)
{!isRegister && <div className="auth-demo-hint">...ProkerFlow2026!...</div>}

// SESUDAH (hilang otomatis dari bundle production Vite)
{!isRegister && (import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_HINT === 'true') && (
  <div className="auth-demo-hint">...</div>
)}
```

---

## 3. Database Production & Strategi Migrasi

- **Basis Data Terkelola:** **Render Managed PostgreSQL** (didefinisikan di `render.yaml`) atau **Neon Serverless PostgreSQL** (keduanya menyediakan TLS/SSL `?sslmode=require`, backup terkelola, dan kompatibel penuh dengan Prisma PostgreSQL provider).
- **Perbedaan Perlakuan Migrasi (Lokal vs Production):**

| Aspek | Pengembangan Lokal (`npx prisma migrate dev`) | Production (`npx prisma migrate deploy`) |
| --- | --- | --- |
| **Tujuan** | Membuat file migrasi SQL baru dari perubahan `schema.prisma`, menerapkan ke DB lokal, dan menjalankan seed. | Hanya mengeksekusi file migrasi yang sudah ada dan ter-commit di `backend/prisma/migrations/` secara berurutan. |
| **Shadow Database** | Memerlukan *shadow database* (hak `CREATEDB`) yang umumnya tidak tersedia pada managed DB free-tier. | Tidak memerlukan *shadow database* dan tidak bersifat interaktif. |
| **Risiko Reset Data** | Dapat menanyakan konfirmasi *drift reset* yang menghapus seluruh tabel dan data. | **Tidak pernah mereset database**; gagal aman (*fail fast*) jika ada konflik skema, menjaga data pengguna production tetap utuh. |
| **Eksekusi di ProkerFlow** | Dijalankan manual oleh developer saat ubah skema. | Otomatis dijalankan pada `startCommand` (`npm run start:deploy` → `prisma migrate deploy && node dist/main.js`) dan `Dockerfile`. |

---

## 4. Konfigurasi CORS Lintas Origin

Karena frontend (`https://<app>.vercel.app`) dan backend (`https://<api>.onrender.com`) berjalan di **origin (domain) berbeda**, browser akan mengirim *preflight request* `OPTIONS` sebelum setiap permintaan yang membawa header `Authorization: Bearer <token>` atau `Content-Type: application/json`.

Konfigurasi spesifik yang membuat komunikasi lintas origin di ProkerFlow berjalan tanpa CORS error:
1. **Allowlist Eksplisit via `CORS_ORIGIN` (`backend/src/main.ts`)**: Backend membaca daftar origin diizinkan dari env var `CORS_ORIGIN`, menormalisasi trailing slash via `normalizeOrigin()`, dan hanya memantulkan `Access-Control-Allow-Origin` untuk domain yang terdaftar.
2. **Header & Method Diizinkan**: `allowedHeaders: ['Content-Type', 'Accept', 'Authorization']` dan `methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']` memastikan preflight untuk JWT Bearer dan seluruh operasi CRUD (`POST`, `PATCH`, `DELETE`) disetujui browser.
3. **Kompatibilitas Helmet CORP (`backend/src/main.ts`)**: `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })` mencegah default Helmet (`same-origin`) memblokir respons API yang dibaca dari domain frontend berbeda sambil tetap mempertahankan seluruh header keamanan (`CSP`, `nosniff`, `X-Frame-Options`, `Referrer-Policy`).

---

## 5. Kendala Nyata / Titik Rawan & Klasifikasi Akar Penyebab

1. **Kendala Nyata #1 — Skrip `start:prod` Gagal di Mode ESM (`Kategori: build / config`)**
   - **Gejala & Diagnosis:** Saat audit `backend/package.json` sebelum deploy, ditemukan skrip bawaan `"start:prod": "node dist/main"` sementara `package.json` memakai `"type": "module"`. Di Node.js ESM, menjalankan `node dist/main` tanpa ekstensi `.js` menyebabkan `ERR_MODULE_NOT_FOUND` saat container production start.
   - **Perbaikan:** Diubah ke `"start:prod": "node dist/main.js"` dan `"start:deploy": "prisma migrate deploy && node dist/main.js"`.
2. **Kendala Nyata #2 — `prisma` CLI Berada di `devDependencies` (`Kategori: build / karakteristik platform`)**
   - **Gejala & Diagnosis:** Di platform PaaS/Docker dengan `NODE_ENV=production` (`npm ci --omit=dev`), `prisma` yang hanya ada di `devDependencies` tidak terpasang pada fase runtime sehingga `prisma migrate deploy` akan gagal sebelum server menyala.
   - **Perbaikan:** Memindahkan `"prisma": "^6.19.3"` ke `dependencies` dan menambahkan `"postinstall": "prisma generate"` serta `"build:prod": "prisma generate && nest build"`.
3. **Kendala Nyata #3 — Typo Variabel Environment `AI_API-KEY` & Error HTTP 400 Gemini (`Kategori: config`)**
   - **Gejala & Diagnosis:** Saat verifikasi key Gemini di `.env`, nama variabel `AI_API-KEY` (tanda hubung) tidak terbaca oleh `process.env.AI_API_KEY`, dan Google Gemini mengembalikan HTTP `400 API_KEY_INVALID` (bukan `401`) ketika key rusak.
   - **Perbaikan:** Menyelaraskan nama `AI_API_KEY` dan menambahkan deteksi `API_KEY_INVALID` pada `AiService.handleUpstreamHttpError()` agar mengembalikan `502 BadGatewayException` yang jelas.
4. **Titik Rawan Karakteristik Platform (`Kategori: karakteristik platform`)**
   - Pada tier gratis Render, layanan backend mengalami *cold start* (~30–50 detik) setelah 15 menit tidak ada traffic, dan di balik reverse proxy seluruh request memiliki IP proxy yang sama. Mitigasinya adalah menambahkan endpoint ringan `GET /health` dengan `@SkipThrottle()` (verifikasi koneksi PostgreSQL via `SELECT 1`) serta `app.set('trust proxy', 1)` agar rate limiting tetap akurat per pengguna asli.
