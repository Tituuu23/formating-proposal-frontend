import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import helmet from 'helmet';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

const DEMO_EMAIL = 'admin@prokerflow.telkom.ac.id';
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'ProkerFlow2026!';

describe('ProkerFlow Proposals API + PostgreSQL + JWT Auth & Security (e2e)', () => {
  let app: INestApplication<App>;

  async function createTestApp(): Promise<INestApplication<App>> {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const nestApp = moduleFixture.createNestApplication();
    nestApp.use(
      helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
      }),
    );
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

  async function loginAsDemo(targetApp: INestApplication<App>): Promise<string> {
    const res = await request(targetApp.getHttpServer())
      .post('/auth/login')
      .send({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
      .expect(200);
    expect(typeof res.body.accessToken).toBe('string');
    return res.body.accessToken;
  }

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET / returns API info with Helmet security headers', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.body.name).toBe('ProkerFlow API');
    expect(res.body.storage).toBe('PostgreSQL + Prisma ORM');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('Rejects unauthenticated or invalid-token requests to private endpoints with 401', async () => {
    await request(app.getHttpServer()).get('/proposals').expect(401);
    await request(app.getHttpServer()).get('/proposals/stats').expect(401);
    await request(app.getHttpServer()).get('/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/proposals')
      .set('Authorization', 'Bearer invalid.token.value')
      .expect(401);
  });

  it('POST /auth/register hashes password with bcrypt in PostgreSQL and returns JWT', async () => {
    const email = `e2e.user.${Date.now()}@prokerflow.telkom.ac.id`;
    const plainPassword = 'SecureE2ePassword!2026';
    const prisma = app.get(PrismaService);

    try {
      const registerRes = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'E2E Security Tester',
          email,
          password: plainPassword,
          organization: 'HMSE Telkom University',
        })
        .expect(201);

      expect(typeof registerRes.body.accessToken).toBe('string');
      expect(registerRes.body.user.email).toBe(email);
      expect(registerRes.body.user.passwordHash).toBeUndefined();

      const dbUser = await prisma.user.findUnique({ where: { email } });
      expect(dbUser).not.toBeNull();
      expect(dbUser!.passwordHash).not.toBe(plainPassword);
      expect(dbUser!.passwordHash).toMatch(/^\$2[ab]\$12\$/);

      const meRes = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.accessToken}`)
        .expect(200);
      expect(meRes.body.email).toBe(email);
    } finally {
      await prisma.user.deleteMany({ where: { email } });
    }
  });

  it('GET /proposals and /proposals/stats work with valid Bearer JWT', async () => {
    const token = await loginAsDemo(app);

    const allRes = await request(app.getHttpServer())
      .get('/proposals')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(Array.isArray(allRes.body)).toBe(true);
    expect(allRes.body.length).toBeGreaterThanOrEqual(2);

    const statsRes = await request(app.getHttpServer())
      .get('/proposals/stats')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(statsRes.body.totalProposals).toBeGreaterThanOrEqual(2);
  });

  it('Authenticated POST -> restart app -> GET -> PATCH -> DELETE persists in PostgreSQL', async () => {
    const token = await loginAsDemo(app);
    const uniqueSuffix = Date.now();
    const payload = {
      judulKegiatan: `Telkom Security Summit E2E ${uniqueSuffix}`,
      namaOrganisasi: 'HIMA S1 Informatika Telkom University',
      penanggungJawab: 'Muhammad Arya Pratama (NIM 1301230045)',
      latarBelakang:
        'Pelatihan keamanan aplikasi web, autentikasi JWT, dan mitigasi OWASP Top 10 untuk mahasiswa.',
      tujuan:
        '1. Menerapkan JWT Auth & bcrypt.\n2. Menguji proteksi endpoint privat.',
      tanggalKegiatan: '2026-12-22',
      lokasi: 'Gedung Damar Auditorium',
      anggaran: 18500000,
      status: 'Draft',
      isPrioritas: true,
    };

    const created = await request(app.getHttpServer())
      .post('/proposals')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);

    const id = created.body.id;

    // Duplicate should trigger 409 ConflictException
    await request(app.getHttpServer())
      .post('/proposals')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(409);

    // Simulate server restart
    await app.close();
    app = await createTestApp();

    const afterRestart = await request(app.getHttpServer())
      .get(`/proposals/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(afterRestart.body.judulKegiatan).toBe(payload.judulKegiatan);

    const updated = await request(app.getHttpServer())
      .patch(`/proposals/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Lengkap', anggaran: 20000000 })
      .expect(200);
    expect(updated.body.status).toBe('Lengkap');

    await request(app.getHttpServer())
      .delete(`/proposals/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/proposals/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });

  it('POST /auth/login enforces rate limiting (429 Too Many Requests after 5 attempts)', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: DEMO_EMAIL, password: 'WrongPassword!' })
        .expect(401);
    }

    const throttledRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: DEMO_EMAIL, password: 'WrongPassword!' })
      .expect(429);

    expect(throttledRes.status).toBe(429);
  });
});
