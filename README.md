# ProkerFlow (FormatingProposal)

Aplikasi fullstack pengelolaan dan pemformatan proposal program kerja organisasi mahasiswa Telkom University. Dibangun dengan **React + Vite** pada sisi frontend dan **NestJS (struktur MVC) + PostgreSQL + Prisma ORM** pada sisi backend sehingga seluruh data proposal tersimpan secara permanen di basis data relasional.

## Struktur Proyek

```text
FormatingProposal/
├── frontend/                              # Frontend React + Vite
│   ├── src/
│   │   ├── components/                    # AppHeader, SummaryCards, ProposalForm, ProposalList, ProposalCard, ProposalPreview
│   │   └── services/proposalsApi.js       # Client REST API ke backend NestJS
│   ├── index.html
│   └── package.json
├── backend/                               # Backend NestJS (MVC + Prisma ORM)
│   ├── prisma/
│   │   ├── schema.prisma                  # Model Prisma Proposal & enum ProposalStatus
│   │   ├── migrations/                    # Riwayat migrasi SQL PostgreSQL (init_proposals)
│   │   └── seed.ts                        # Seed awal 2 proposal contoh (idempotent)
│   ├── src/
│   │   ├── main.ts                        # dotenv + Global ValidationPipe + CORS (port 3001)
│   │   ├── app.module.ts                  # Import PrismaModule & ProposalsModule
│   │   ├── app.controller.ts              # GET / (info API & daftar endpoint)
│   │   ├── prisma/
│   │   │   ├── prisma.module.ts           # @Global() module penyedia PrismaService
│   │   │   └── prisma.service.ts          # PrismaClient provider (OnModuleInit / OnModuleDestroy)
│   │   └── proposals/
│   │       ├── entities/proposal.entity.ts
│   │       ├── dto/create-proposal.dto.ts
│   │       ├── dto/update-proposal.dto.ts
│   │       ├── proposals.controller.ts    # Controller CRUD (tidak diubah sejak Pekan 9)
│   │       ├── proposals-stats.controller.ts # Endpoint statistik GET /proposals/stats
│   │       ├── proposals.service.ts       # Implementasi CRUD & query lanjutan via PrismaService
│   │       └── proposals.module.ts
│   ├── .env.example                       # Contoh konfigurasi DATABASE_URL & PORT
│   └── requests.http                      # Koleksi uji REST Client (VS Code)
└── docs/screenshots/                      # Bukti pengujian Bab 9 & Bab 10 (Desktop & Mobile)
```

## Model Prisma (`Proposal`) & Skema PostgreSQL

Model utama didefinisikan di `backend/prisma/schema.prisma` dan dipetakan ke tabel `public.proposals` pada basis data PostgreSQL `prokerflow_db` dengan enum `ProposalStatus` (`Draft` | `Lengkap`):

| Field Prisma | Kolom PostgreSQL | Tipe Prisma / SQL | Validasi (`class-validator`) |
| --- | --- | --- | --- |
| `id` | `id` | `Int` / `SERIAL PK` | Auto-increment PostgreSQL |
| `judulKegiatan` | `judul_kegiatan` | `String` / `VARCHAR(255)` | `@IsString`, `@IsNotEmpty`, `@MinLength(5)` |
| `namaOrganisasi` | `nama_organisasi` | `String` / `VARCHAR(255)` | `@IsString`, `@IsNotEmpty`, `@MinLength(3)` |
| `penanggungJawab` | `penanggung_jawab` | `String` / `VARCHAR(255)` | `@IsString`, `@IsNotEmpty`, `@MinLength(3)` |
| `latarBelakang` | `latar_belakang` | `String` / `TEXT` | `@IsString`, `@IsNotEmpty`, `@MinLength(10)` |
| `tujuan` | `tujuan` | `String` / `TEXT` | `@IsString`, `@IsNotEmpty`, `@MinLength(10)` |
| `tanggalKegiatan` | `tanggal_kegiatan` | `String` / `VARCHAR(20)` | `@IsDateString` (ISO `YYYY-MM-DD`) |
| `lokasi` | `lokasi` | `String` / `VARCHAR(255)` | `@IsString`, `@IsNotEmpty`, `@MinLength(3)` |
| `anggaran` | `anggaran` | `Float` / `DOUBLE PRECISION` | `@Type(() => Number)`, `@IsNumber`, `@Min(0)` |
| `status` | `status` | `ProposalStatus` (`Draft` \| `Lengkap`) | `@IsOptional`, `@IsIn(['Draft', 'Lengkap'])` |
| `isPrioritas` | `is_prioritas` | `Boolean` / `BOOLEAN` | `@IsOptional`, `@IsBoolean` |
| `createdAt` | `created_at` | `DateTime` / `TIMESTAMP(3)` | Otomatis `@default(now())` |
| `updatedAt` | `updated_at` | `DateTime` / `TIMESTAMP(3)` | Otomatis `@updatedAt` |

## Daftar Endpoint REST API

Base URL default: `http://localhost:3001`

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/` | Menampilkan status API, storage (`PostgreSQL + Prisma ORM`), & daftar endpoint |
| `GET` | `/proposals` | Mengambil seluruh daftar proposal dari PostgreSQL (mendukung Prisma `where` filter `?status=` dan `?search=`) |
| `GET` | `/proposals/stats` | Query lanjutan Prisma (`count`, `aggregate`, `groupBy`) untuk statistik proposal & anggaran (mendukung `?status=` dan `?isPrioritas=true\|false`) |
| `GET` | `/proposals/:id` | Mengambil detail satu proposal berdasarkan ID |
| `POST` | `/proposals` | Menambahkan proposal baru ke PostgreSQL (validasi DTO via global `ValidationPipe`) |
| `PATCH` | `/proposals/:id` | Memperbarui sebagian/seluruh field proposal di PostgreSQL |
| `DELETE` | `/proposals/:id` | Menghapus proposal berdasarkan ID dari PostgreSQL |

### Penanganan Error (Built-in NestJS Exceptions)

- **`400 BadRequestException`**: Validasi `class-validator` gagal pada `ValidationPipe` global, parameter ID bukan angka (`ParseIntPipe`), payload `PATCH` kosong, atau parameter filter stats tidak valid.
- **`404 NotFoundException`**: Proposal dengan `id` yang diminta tidak ditemukan pada `GET`, `PATCH`, atau `DELETE`.
- **`409 ConflictException`**: Proposal dengan `judulKegiatan` dan `namaOrganisasi` yang sama sudah terdaftar di PostgreSQL.

## Cara Menjalankan

### 1. Siapkan PostgreSQL & Environment Backend

1. Pastikan layanan PostgreSQL lokal berjalan di port `5432`, lalu buat basis data `prokerflow_db`:
   ```sql
   CREATE DATABASE prokerflow_db;
   ```
2. Salin `backend/.env.example` menjadi `backend/.env` dan sesuaikan variabel `DATABASE_URL` serta `PORT`.

### 2. Migrasi Prisma, Seed Awal, & Jalankan Backend NestJS

```bash
cd backend
npm install
npx prisma migrate dev --name init_proposals
npm run prisma:seed
npm run start:dev
```

Backend berjalan di `http://localhost:3001`. Koleksi request REST Client tersedia di `backend/requests.http`.

### 3. Jalankan Frontend React

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173` dan otomatis terhubung ke `http://localhost:3001` (dapat diubah via `VITE_API_URL`, lihat `frontend/.env.example`).

### 4. Menjalankan Pengujian Otomatis

```bash
cd backend
npm run build     # Kompilasi TypeScript NestJS
npm run lint      # Oxlint type-aware check
npm test          # Unit test Service & Controller (Vitest)
npm run test:e2e  # E2E HTTP CRUD, Stats & Persistensi Restart PostgreSQL
```

## Dokumentasi Screenshot Pengujian

### A. Bab 10 — Integrasi PostgreSQL, Prisma ORM, Persistensi & Tampilan Desktop/Mobile

1. **Migrasi Prisma (`npx prisma migrate dev`) & Struktur Tabel PostgreSQL (`prokerflow_db`)**
   ![Bab 10 Prisma Migration & PostgreSQL](docs/screenshots/13-bab10-prisma-migration-db.png)

2. **Uji CRUD & Persistensi Data Permanen Setelah Restart Server NestJS**
   ![Bab 10 CRUD & Restart Persistence](docs/screenshots/14-bab10-crud-restart-persistence.png)

3. **Endpoint Query Lanjutan Prisma (`GET /proposals/stats` dengan `count`/`aggregate`/`groupBy` & Filter `where`)**
   ![Bab 10 Advanced Query Stats & Filter](docs/screenshots/15-bab10-advanced-query-stats.png)

4. **Tampilan Fullstack Desktop (`1440px`) — Data Termuat dari PostgreSQL**
   ![Bab 10 Frontend Desktop](docs/screenshots/16-bab10-frontend-desktop.png)

5. **Tampilan Fullstack Mobile (`390px`) — Responsif & Terhubung PostgreSQL**
   ![Bab 10 Frontend Mobile](docs/screenshots/17-bab10-frontend-mobile.png)

### B. Bab 9 — Pengujian REST Client per Method & Skenario Error

1. **GET `/proposals` (200 OK)**
   ![GET All Proposals](docs/screenshots/01-rest-get-all.png)

2. **GET `/proposals/1` (200 OK)**
   ![GET Proposal by ID](docs/screenshots/02-rest-get-one.png)

3. **POST `/proposals` (201 Created)**
   ![POST Create Proposal](docs/screenshots/03-rest-post-create.png)

4. **PATCH `/proposals/3` (200 OK)**
   ![PATCH Update Proposal](docs/screenshots/04-rest-patch-update.png)

5. **DELETE `/proposals/3` (200 OK)**
   ![DELETE Proposal](docs/screenshots/05-rest-delete.png)

6. **Error 400 Bad Request (`ValidationPipe` Global)**
   ![Error 400 ValidationPipe](docs/screenshots/06-rest-error-validation-400.png)

7. **Error 404 `NotFoundException`**
   ![Error 404 NotFoundException](docs/screenshots/07-rest-error-notfound-404.png)

8. **Error 409 `ConflictException` (Data Duplikat)**
   ![Error 409 ConflictException](docs/screenshots/08-rest-error-conflict-409.png)

### C. Integrasi Fullstack CRUD (Create, Update, Delete)

1. **Tampilan Awal (Fetch `GET /proposals` dari Backend)**
   ![Frontend Initial Load](docs/screenshots/09-fe-initial-load.png)

2. **Alur Tambah Data (`POST /proposals`)**
   ![Frontend Create Proposal](docs/screenshots/10-fe-create-proposal.png)

3. **Alur Ubah Data (`PATCH /proposals/:id`)**
   ![Frontend Update Proposal](docs/screenshots/11-fe-edit-proposal.png)

4. **Alur Hapus Data (`DELETE /proposals/:id`)**
   ![Frontend Delete Proposal](docs/screenshots/12-fe-delete-proposal.png)
