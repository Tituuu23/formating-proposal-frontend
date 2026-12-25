import type { ProposalStatus } from '../proposals/entities/proposal.entity.js';

export type AiProviderName = 'groq' | 'gemini' | 'openrouter';

export interface NormalizedProposalDraft {
  judulKegiatan: string;
  namaOrganisasi: string;
  penanggungJawab: string;
  latarBelakang: string;
  tujuan: string;
  tanggalKegiatan: string;
  lokasi: string;
  anggaran: number;
  status: ProposalStatus;
  isPrioritas: boolean;
}

export interface AiDraftMetadata {
  provider: AiProviderName;
  model: string;
  humanReviewRequired: true;
  usedFallbackFields: string[];
  warnings: string[];
  promptInjectionDetected: boolean;
}

export interface AiProposalDraftResponse {
  draft: NormalizedProposalDraft;
  meta: AiDraftMetadata;
}
