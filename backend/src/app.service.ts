import { Injectable } from '@nestjs/common';

export interface ApiInfoResponse {
  name: string;
  description: string;
  status: string;
  endpoints: {
    listProposals: string;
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
        'NestJS MVC REST API untuk pengelolaan proposal program kerja himpunan mahasiswa Telkom University',
      status: 'running',
      endpoints: {
        listProposals: 'GET /proposals',
        getProposalById: 'GET /proposals/:id',
        createProposal: 'POST /proposals',
        updateProposal: 'PATCH /proposals/:id',
        deleteProposal: 'DELETE /proposals/:id',
      },
    };
  }
}
