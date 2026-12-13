import type { Request } from 'express';

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  organization: string;
  createdAt: Date;
}

export interface JwtPayload {
  sub: number;
  email: string;
  name: string;
  organization: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthenticatedUser;
}

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}
