# ProkerFlow (FormatingProposal)

Aplikasi fullstack pengelolaan dan pemformatan proposal program kerja organisasi mahasiswa Telkom University. Dibangun dengan **React + Vite** pada sisi frontend dan **NestJS (struktur MVC)** pada sisi backend.

## Struktur Proyek

```text
FormatingProposal/
├── frontend/                    # Frontend React + Vite
│   ├── src/
│   │   ├── components/          # AppHeader, SummaryCards, ProposalForm, ProposalList, ProposalCard, ProposalPreview
│   │   └── services/proposalsApi.js # Client REST API ke backend NestJS
│   ├── index.html
│   └── package.json
├── backend/                     # Backend NestJS (MVC)
│   ├── src/
│   │   ├── main.ts              # Global ValidationPipe + CORS (port 3001)
│   │   ├── app.controller.ts    # GET / (info API & daftar endpoint)
│   │   └── proposals/
│   │       ├── entities/proposal.entity.ts
│   │       ├── dto/create-proposal.dto.ts
│   │       ├── dto/update-proposal.dto.ts
│   │       ├── proposals.controller.ts
│   │       ├── proposals.service.ts
│   │       └── proposals.module.ts
│   └── requests.http            # Koleksi uji REST Client (VS Code)
└── docs/screenshots/            # Bukti pengujian REST Client & integrasi frontend
```

## Model Data Utama (`Proposal`)

Resource utama `proposals` dibuat menggunakan Nest CLI (`nest g resource proposals`) dengan 13 field bertipe data bervariasi (`number`, `string`, union `'Draft' | 'Lengkap'`, `boolean`, dan `Date`):

| Field | Tipe | Validasi (`class-validator`) |
| --- | --- | --- |
| `id` | `number` | Auto-increment in-memory |
| `judulKegiatan` | `string` | `@IsString`, `@IsNotEmpty`, `@MinLength(5)` |
| `namaOrganisasi` | `string` | `@IsString`, `@IsNotEmpty`, `@MinLength(3)` |
| `penanggungJawab` | `string` | `@IsString`, `@IsNotEmpty`, `@MinLength(3)` |
| `latarBelakang` | `string` | `@IsString`, `@IsNotEmpty`, `@MinLength(10)` |
| `tujuan` | `string` | `@IsString`, `@IsNotEmpty`, `@MinLength(10)` |
| `tanggalKegiatan` | `string` | `@IsDateString` (ISO `YYYY-MM-DD`) |
| `lokasi` | `string` | `@IsString`, `@IsNotEmpty`, `@MinLength(3)` |
| `anggaran` | `number` | `@Type(() => Number)`, `@IsNumber`, `@Min(0)` |
| `status` | `'Draft' \| 'Lengkap'` | `@IsOptional`, `@IsIn(['Draft', 'Lengkap'])` |
| `isPrioritas` | `boolean` | `@IsOptional`, `@IsBoolean` |
| `createdAt` | `Date` | Otomatis saat dibuat |
| `updatedAt` | `Date` | Otomatis saat diperbarui |

## Daftar Endpoint REST API

Base URL default: `http://localhost:3001`

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/` | Menampilkan status & daftar endpoint ProkerFlow API |
| `GET` | `/proposals` | Mengambil seluruh daftar proposal (mendukung query `?status=` dan `?search=`) |
| `GET` | `/proposals/:id` | Mengambil detail satu proposal berdasarkan ID |
| `POST` | `/proposals` | Menambahkan proposal baru (validasi DTO via global `ValidationPipe`) |
| `PATCH` | `/proposals/:id` | Memperbarui sebagian/seluruh field proposal |
| `DELETE` | `/proposals/:id` | Menghapus proposal berdasarkan ID |

### Penanganan Error (Built-in NestJS Exceptions)

- **`400 BadRequestException`**: Validasi `class-validator` gagal pada `ValidationPipe` global, parameter ID bukan angka (`ParseIntPipe`), atau payload `PATCH` kosong.
- **`404 NotFoundException`**: Proposal dengan `id` yang diminta tidak ditemukan pada `GET`, `PATCH`, atau `DELETE`.
- **`409 ConflictException`**: Proposal dengan `judulKegiatan` dan `namaOrganisasi` yang sama sudah terdaftar.

## Cara Menjalankan

### 1. Jalankan Backend NestJS

```bash
cd backend
npm install
npm run start:dev
```

Backend berjalan di `http://localhost:3001`. Koleksi request REST Client tersedia di `backend/requests.http`.

### 2. Jalankan Frontend React

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173` dan otomatis terhubung ke `http://localhost:3001` (dapat diubah via `VITE_API_URL`, lihat `frontend/.env.example`).

### 3. Menjalankan Pengujian Otomatis

```bash
cd backend
npm test          # Unit test Service & Controller (Vitest)
npm run test:e2e  # E2E HTTP CRUD & Exception tests
```

## Dokumentasi Screenshot Pengujian

### A. Pengujian REST Client per Method & Skenario Error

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

### B. Integrasi Fullstack Frontend React + Backend NestJS

1. **Tampilan Awal (Fetch `GET /proposals` dari Backend)**
   ![Frontend Initial Load](docs/screenshots/09-fe-initial-load.png)

2. **Alur Tambah Data (`POST /proposals`)**
   ![Frontend Create Proposal](docs/screenshots/10-fe-create-proposal.png)

3. **Alur Ubah Data (`PATCH /proposals/:id`)**
   ![Frontend Update Proposal](docs/screenshots/11-fe-edit-proposal.png)

4. **Alur Hapus Data (`DELETE /proposals/:id`)**
   ![Frontend Delete Proposal](docs/screenshots/12-fe-delete-proposal.png)
