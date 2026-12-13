import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { vi } from 'vitest';
import { JwtAuthGuard } from './jwt-auth.guard.js';

function createMockContext(authorization?: string): {
  context: ExecutionContext;
  request: { headers: Record<string, string>; user?: unknown };
} {
  const request: { headers: Record<string, string>; user?: unknown } = {
    headers: authorization ? { authorization } : {},
  };

  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  return { context, request };
}

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtMock: { verifyAsync: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    jwtMock = { verifyAsync: vi.fn() };
    guard = new JwtAuthGuard(jwtMock as unknown as JwtService);
  });

  it('should throw UnauthorizedException when Authorization header is missing', async () => {
    const { context } = createMockContext();
    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException when scheme is not Bearer or token invalid', async () => {
    const { context: badScheme } = createMockContext('Basic dXNlcjpwYXNz');
    await expect(guard.canActivate(badScheme)).rejects.toThrow(
      UnauthorizedException,
    );

    jwtMock.verifyAsync.mockRejectedValueOnce(new Error('invalid signature'));
    const { context: badToken } = createMockContext('Bearer tampered.jwt.token');
    await expect(guard.canActivate(badToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should allow valid Bearer token and attach payload to request.user', async () => {
    const payload = {
      sub: 1,
      email: 'admin@prokerflow.telkom.ac.id',
      name: 'Dimas',
      organization: 'HIMA',
    };
    jwtMock.verifyAsync.mockResolvedValueOnce(payload);

    const { context, request } = createMockContext('Bearer valid.jwt.token');
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(payload);
  });
});
