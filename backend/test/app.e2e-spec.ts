import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('ProkerFlow Proposals API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET / returns ProkerFlow API info', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.body.name).toBe('ProkerFlow API');
    expect(res.body.status).toBe('running');
    expect(res.body.endpoints.listProposals).toBe('GET /proposals');
  });

  it('GET /proposals returns seeded list', async () => {
    const res = await request(app.getHttpServer())
      .get('/proposals')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(2);
  });

  it('GET /proposals/:id returns 404 when proposal does not exist', async () => {
    await request(app.getHttpServer()).get('/proposals/999').expect(404);
  });

  it('POST /proposals validates DTO via global ValidationPipe', async () => {
    await request(app.getHttpServer())
      .post('/proposals')
      .send({
        judulKegiatan: 'AI',
        anggaran: -100,
        status: 'InvalidStatus',
      })
      .expect(400);
  });

  it('POST -> GET -> PATCH -> DELETE full lifecycle works and rejects duplicates', async () => {
    const payload = {
      judulKegiatan: 'Telkom Informatics Olympiad 2026',
      namaOrganisasi: 'HIMA S1 Informatika Telkom University',
      penanggungJawab: 'Muhammad Arya Pratama (NIM 1301230045)',
      latarBelakang:
        'Kompetisi pemrograman dan rekayasa perangkat lunak untuk mahasiswa tingkat nasional.',
      tujuan:
        '1. Mengasah problem solving.\n2. Memamerkan inovasi karya mahasiswa.',
      tanggalKegiatan: '2026-12-14',
      lokasi: 'Gedung Damar Auditorium',
      anggaran: 18500000,
      status: 'Draft',
      isPrioritas: true,
    };

    const created = await request(app.getHttpServer())
      .post('/proposals')
      .send(payload)
      .expect(201);

    const id = created.body.id;
    expect(id).toBe(3);

    // Duplicate should trigger 409 ConflictException
    await request(app.getHttpServer())
      .post('/proposals')
      .send(payload)
      .expect(409);

    // PATCH update
    const updated = await request(app.getHttpServer())
      .patch(`/proposals/${id}`)
      .send({ status: 'Lengkap', anggaran: 20000000 })
      .expect(200);

    expect(updated.body.status).toBe('Lengkap');
    expect(updated.body.anggaran).toBe(20000000);

    // DELETE
    await request(app.getHttpServer()).delete(`/proposals/${id}`).expect(200);

    // Verify deleted
    await request(app.getHttpServer()).get(`/proposals/${id}`).expect(404);
  });
});
