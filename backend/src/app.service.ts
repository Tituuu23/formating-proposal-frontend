import { Injectable } from '@nestjs/common';

export interface ApiInfoResponse {
  name: string;
  description: string;
  status: string;
  storage: string;
  endpoints: {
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
        'NestJS MVC REST API untuk pengelolaan proposal program kerja himpunan mahasiswa Telkom University dengan PostgreSQL dan Prisma ORM',
      status: 'running',
      storage: 'PostgreSQL + Prisma ORM',
      endpoints: {
        listProposals: 'GET /proposals',
        proposalStats: 'GET /proposals/stats',
        getProposalById: 'GET /proposals/:id',
        createProposal: 'POST /proposals',
        updateProposal: 'PATCH /proposals/:id',
        deleteProposal: 'DELETE /proposals/:id',
      },
    };
  }
}
