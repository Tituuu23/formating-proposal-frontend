import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  let jwtMock: {
    signAsync: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    prismaMock = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    };
    jwtMock = {
      signAsync: vi.fn().mockResolvedValue('signed.jwt.token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should hash password with bcrypt on register and issue accessToken', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation(
      async ({ data }: { data: { name: string; email: string; organization: string; passwordHash: string } }) => ({
        id: 10,
        name: data.name,
        email: data.email,
        organization: data.organization,
        createdAt: new Date(),
      }),
    );

    const res = await service.register({
      name: 'Raka Pratama',
      email: 'RAKA@telkom.ac.id',
      password: 'StrongPassword123!',
      organization: 'HMSE Telkom University',
    });

    const createCall = prismaMock.user.create.mock.calls[0][0];
    expect(createCall.data.email).toBe('raka@telkom.ac.id');
    expect(createCall.data.passwordHash).not.toBe('StrongPassword123!');
    expect(createCall.data.passwordHash).toMatch(/^\$2[ab]\$12\$/);
    expect(await bcrypt.compare('StrongPassword123!', createCall.data.passwordHash)).toBe(true);
    expect(res.accessToken).toBe('signed.jwt.token');
    expect(res.tokenType).toBe('Bearer');
    expect('passwordHash' in res.user).toBe(false);
  });

  it('should reject duplicate email registration with ConflictException', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 1 });

    await expect(
      service.register({
        name: 'Duplicate User',
        email: 'admin@prokerflow.telkom.ac.id',
        password: 'StrongPassword123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should verify bcrypt password on login and issue accessToken', async () => {
    const hash = await bcrypt.hash('MySecret2026!', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 1,
      name: 'Dimas Rizky',
      email: 'admin@prokerflow.telkom.ac.id',
      organization: 'HIMA S1 Informatika',
      passwordHash: hash,
      createdAt: new Date(),
    });

    const res = await service.login({
      email: 'admin@prokerflow.telkom.ac.id',
      password: 'MySecret2026!',
    });

    expect(res.accessToken).toBe('signed.jwt.token');
    expect(res.user.email).toBe('admin@prokerflow.telkom.ac.id');
  });

  it('should reject invalid password or unknown email with UnauthorizedException', async () => {
    const hash = await bcrypt.hash('CorrectPassword!', 10);
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: 1,
      name: 'Dimas',
      email: 'admin@prokerflow.telkom.ac.id',
      organization: 'HIMA',
      passwordHash: hash,
      createdAt: new Date(),
    });

    await expect(
      service.login({
        email: 'admin@prokerflow.telkom.ac.id',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow(UnauthorizedException);

    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.login({
        email: 'unknown@telkom.ac.id',
        password: 'AnyPassword!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
