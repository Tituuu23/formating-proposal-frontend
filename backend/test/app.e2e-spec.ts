import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('ProkerFlow Proposals API + PostgreSQL/Prisma (e2e)', () => {
  let app: INestApplication<App>;

  async function createTestApp(): Promise<INestApplication<App>> {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const nestApp = moduleFixture.createNestApplication();
    nestApp.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await nestApp.init();
    return nestApp;
  }

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET / returns ProkerFlow API info with PostgreSQL + Prisma storage', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.body.name).toBe('ProkerFlow API');
    expect(res.body.status).toBe('running');
    expect(res.body.storage).toBe('PostgreSQL + Prisma ORM');
    expect(res.body.endpoints.listProposals).toBe('GET /proposals');
    expect(res.body.endpoints.proposalStats).toBe('GET /proposals/stats');
  });

  it('GET /proposals returns persisted proposals and supports Prisma where filters', async () => {
    const allRes = await request(app.getHttpServer())
      .get('/proposals')
      .expect(200);
    expect(Array.isArray(allRes.body)).toBe(true);
    expect(allRes.body.length).toBeGreaterThanOrEqual(2);

    const filteredRes = await request(app.getHttpServer())
      .get('/proposals?status=Lengkap&search=TechFest')
      .expect(200);
    expect(filteredRes.body.length).toBeGreaterThanOrEqual(1);
    expect(filteredRes.body[0].status).toBe('Lengkap');
  });

  it('GET /proposals/stats returns Prisma count & aggregate statistics', async () => {
    const res = await request(app.getHttpServer())
      .get('/proposals/stats')
      .expect(200);

    expect(res.body.totalProposals).toBeGreaterThanOrEqual(2);
    expect(res.body.draftCount).toBeGreaterThanOrEqual(1);
    expect(res.body.lengkapCount).toBeGreaterThanOrEqual(1);
    expect(res.body.totalAnggaran).toBeGreaterThan(0);
    expect(Array.isArray(res.body.byOrganisasi)).toBe(true);

    const priorityRes = await request(app.getHttpServer())
      .get('/proposals/stats?isPrioritas=true')
      .expect(200);
    expect(priorityRes.body.prioritasCount).toBe(
      priorityRes.body.totalProposals,
    );
  });

  it('GET /proposals/:id returns 404 when proposal does not exist', async () => {
    await request(app.getHttpServer()).get('/proposals/999999').expect(404);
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

  it('POST -> restart app -> GET -> PATCH -> DELETE persists permanently in PostgreSQL', async () => {
    const uniqueSuffix = Date.now();
    const payload = {
      judulKegiatan: `Telkom Informatics Olympiad E2E ${uniqueSuffix}`,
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
    expect(typeof id).toBe('number');

    // Duplicate should trigger 409 ConflictException via Prisma lookup
    await request(app.getHttpServer())
      .post('/proposals')
      .send(payload)
      .expect(409);

    // Simulate full server restart (close app, spin up fresh NestJS instance)
    await app.close();
    app = await createTestApp();

    // Verify record persisted in PostgreSQL across restart
    const afterRestart = await request(app.getHttpServer())
      .get(`/proposals/${id}`)
      .expect(200);
    expect(afterRestart.body.judulKegiatan).toBe(payload.judulKegiatan);

    // PATCH update
    const updated = await request(app.getHttpServer())
      .patch(`/proposals/${id}`)
      .send({ status: 'Lengkap', anggaran: 20000000 })
      .expect(200);

    expect(updated.body.status).toBe('Lengkap');
    expect(updated.body.anggaran).toBe(20000000);

    // DELETE cleanup
    await request(app.getHttpServer()).delete(`/proposals/${id}`).expect(200);

    // Verify deleted
    await request(app.getHttpServer()).get(`/proposals/${id}`).expect(404);
  });
});
