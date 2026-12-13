import { Injectable } from '@nestjs/common';

export interface ApiInfoResponse {
  name: string;
  description: string;
  status: string;
  storage: string;
  security: string[];
  endpoints: {
    register: string;
    login: string;
    profile: string;
    listProposals: string;
    proposalStats: string;
    getProposalById: string;
    createProposal: string;
    updateProposal: string;
    deleteProposal: string;
  };
}

@Injectable()
export class AppService {
  getApiInfo(): ApiInfoResponse {
    return {
      name: 'ProkerFlow API',
      description:
        'NestJS MVC REST API untuk pengelolaan proposal program kerja himpunan mahasiswa Telkom University dengan PostgreSQL, Prisma ORM, JWT Auth, Helmet, dan Rate Limiting',
      status: 'running',
      storage: 'PostgreSQL + Prisma ORM',
      security: [
        'bcrypt password hashing (cost 12)',
        'JWT Bearer Auth Guard',
        'Helmet HTTP security headers',
        'Throttler login rate limiting (5 req/min)',
      ],
      endpoints: {
        register: 'POST /auth/register',
        login: 'POST /auth/login',
        profile: 'GET /auth/me (Bearer JWT)',
        listProposals: 'GET /proposals (Bearer JWT)',
        proposalStats: 'GET /proposals/stats (Bearer JWT)',
        getProposalById: 'GET /proposals/:id (Bearer JWT)',
        createProposal: 'POST /proposals (Bearer JWT)',
        updateProposal: 'PATCH /proposals/:id (Bearer JWT)',
        deleteProposal: 'DELETE /proposals/:id (Bearer JWT)',
      },
    };
  }
}
