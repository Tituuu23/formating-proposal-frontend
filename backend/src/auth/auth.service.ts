import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AuthResponse,
  AuthenticatedUser,
  JwtPayload,
} from './auth.types.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

const BCRYPT_SALT_ROUNDS = 12;
// Precomputed valid bcrypt hash used to equalize response timing on unknown emails
const DUMMY_BCRYPT_HASH =
  '$2b$12$invaliduserdummyhashtopreventtimingenumeration0000000';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private async issueAuthResponse(
    user: AuthenticatedUser,
  ): Promise<AuthResponse> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      organization: user.organization,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: process.env.JWT_EXPIRES_IN || '1h',
      user,
    };
  }

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const email = this.normalizeEmail(registerDto.email);

    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        `Email "${email}" sudah terdaftar. Silakan masuk menggunakan akun Anda.`,
      );
    }

    const passwordHash = await bcrypt.hash(
      registerDto.password,
      BCRYPT_SALT_ROUNDS,
    );

    const createdUser = await this.prisma.user.create({
      data: {
        name: registerDto.name.trim(),
        email,
        organization:
          registerDto.organization?.trim() || 'HMSE Telkom University',
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        organization: true,
        createdAt: true,
      },
    });

    return this.issueAuthResponse(createdUser);
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const email = this.normalizeEmail(loginDto.email);

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        organization: true,
        passwordHash: true,
        createdAt: true,
      },
    });

    if (!user) {
      await bcrypt.compare(loginDto.password, DUMMY_BCRYPT_HASH);
      throw new UnauthorizedException('Email atau password tidak valid');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau password tidak valid');
    }

    return this.issueAuthResponse({
      id: user.id,
      name: user.name,
      email: user.email,
      organization: user.organization,
      createdAt: user.createdAt,
    });
  }

  async getProfile(userId: number): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        organization: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Akun pengguna tidak ditemukan');
    }

    return user;
  }
}
