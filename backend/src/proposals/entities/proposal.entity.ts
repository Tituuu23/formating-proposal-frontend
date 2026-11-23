export type ProposalStatus = 'Draft' | 'Lengkap';

export class Proposal {
  id: number;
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
  createdAt: Date;
  updatedAt: Date;
}
