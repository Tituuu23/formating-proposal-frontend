import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProposalDto } from './dto/create-proposal.dto.js';
import { UpdateProposalDto } from './dto/update-proposal.dto.js';
import { Proposal } from './entities/proposal.entity.js';

@Injectable()
export class ProposalsService {
  private proposals: Proposal[] = [
    {
      id: 1,
      judulKegiatan: 'TechFest Telkom 2026: AI & Robotics Exhibition',
      namaOrganisasi: 'HIMA S1 Informatika Telkom University',
      penanggungJawab: 'Dimas Rizky Ramadhan (NIM 1301223049)',
      latarBelakang:
        'Perkembangan pesat kecerdasan buatan dan otomasi robotika menuntut mahasiswa untuk memiliki daya saing global. Melalui TechFest Telkom 2026, mahasiswa diberikan panggung apresiasi, kompetisi ide solutif, serta jejaring dengan praktisi industri.',
      tujuan:
        '1. Menyelenggarakan kompetisi inovasi AI tingkat nasional.\n2. Memamerkan prototipe teknologi karya mahasiswa Telkom University.\n3. Menghubungkan bakat mahasiswa dengan kebutuhan industri teknologi.',
      tanggalKegiatan: '2026-11-20',
      lokasi: 'Auditorium Gedung Damar & Telkom Convention Hall',
      anggaran: 15000000,
      status: 'Lengkap',
      isPrioritas: true,
      createdAt: new Date('2026-10-24T07:00:00.000Z'),
      updatedAt: new Date('2026-10-24T07:00:00.000Z'),
    },
    {
      id: 2,
      judulKegiatan: 'Upgrading Organisasi & Leadership Training Himpunan',
      namaOrganisasi: 'BEM Fakultas Informatika Telkom University',
      penanggungJawab: 'Annisa Putri Maharani (NIM 1302220012)',
      latarBelakang:
        'Transisi kepengurusan memerlukan pembinaan kepemimpinan dan manajemen organisasi yang terstruktur agar seluruh pengurus memahami alur koordinasi dan tata kelola program kerja yang akuntabel.',
      tujuan:
        '1. Membangun sinergi dan solidaritas antardivisi kepengurusan.\n2. Memberikan pelatihan tata kelola administrasi dan penganggaran kegiatan.\n3. Menyusun roadmap pelaksanaan program kerja satu periode ke depan.',
      tanggalKegiatan: '2026-12-05',
      lokasi: 'Ruang Multimedia Gedung Tokong Nanas (GKU) & Zoom',
      anggaran: 8500000,
      status: 'Draft',
      isPrioritas: false,
      createdAt: new Date('2026-10-24T08:00:00.000Z'),
      updatedAt: new Date('2026-10-24T08:00:00.000Z'),
    },
  ];

  private nextId = 3;

  private normalize(value: string): string {
    return value.trim().toLowerCase();
  }

  private assertNoDuplicate(
    judulKegiatan: string,
    namaOrganisasi: string,
    excludeId?: number,
  ): void {
    const normalizedTitle = this.normalize(judulKegiatan);
    const normalizedOrg = this.normalize(namaOrganisasi);

    const duplicate = this.proposals.find(
      (item) =>
        item.id !== excludeId &&
        this.normalize(item.judulKegiatan) === normalizedTitle &&
        this.normalize(item.namaOrganisasi) === normalizedOrg,
    );

    if (duplicate) {
      throw new ConflictException(
        `Proposal dengan judul "${judulKegiatan.trim()}" untuk organisasi "${namaOrganisasi.trim()}" sudah terdaftar (ID #${duplicate.id})`,
      );
    }
  }

  create(createProposalDto: CreateProposalDto): Proposal {
    this.assertNoDuplicate(
      createProposalDto.judulKegiatan,
      createProposalDto.namaOrganisasi,
    );

    const now = new Date();
    const newProposal: Proposal = {
      id: this.nextId++,
      judulKegiatan: createProposalDto.judulKegiatan.trim(),
      namaOrganisasi: createProposalDto.namaOrganisasi.trim(),
      penanggungJawab: createProposalDto.penanggungJawab.trim(),
      latarBelakang: createProposalDto.latarBelakang.trim(),
      tujuan: createProposalDto.tujuan.trim(),
      tanggalKegiatan: createProposalDto.tanggalKegiatan,
      lokasi: createProposalDto.lokasi.trim(),
      anggaran: createProposalDto.anggaran,
      status: createProposalDto.status ?? 'Draft',
      isPrioritas: createProposalDto.isPrioritas ?? false,
      createdAt: now,
      updatedAt: now,
    };

    this.proposals.unshift(newProposal);
    return newProposal;
  }

  findAll(status?: string, search?: string): Proposal[] {
    let result = [...this.proposals];

    if (status && status.toUpperCase() !== 'ALL') {
      const targetStatus = status.trim().toLowerCase();
      result = result.filter(
        (item) => item.status.toLowerCase() === targetStatus,
      );
    }

    if (search && search.trim()) {
      const keyword = search.trim().toLowerCase();
      result = result.filter(
        (item) =>
          item.judulKegiatan.toLowerCase().includes(keyword) ||
          item.namaOrganisasi.toLowerCase().includes(keyword) ||
          item.penanggungJawab.toLowerCase().includes(keyword),
      );
    }

    return result;
  }

  findOne(id: number): Proposal {
    const proposal = this.proposals.find((item) => item.id === id);
    if (!proposal) {
      throw new NotFoundException(`Proposal dengan ID ${id} tidak ditemukan`);
    }
    return proposal;
  }

  update(id: number, updateProposalDto: UpdateProposalDto): Proposal {
    const existing = this.findOne(id);

    const hasUpdatableField = Object.values(updateProposalDto).some(
      (value) => value !== undefined,
    );
    if (!hasUpdatableField) {
      throw new BadRequestException(
        'Minimal satu field harus dikirim untuk memperbarui proposal',
      );
    }

    const nextTitle =
      updateProposalDto.judulKegiatan?.trim() ?? existing.judulKegiatan;
    const nextOrg =
      updateProposalDto.namaOrganisasi?.trim() ?? existing.namaOrganisasi;

    this.assertNoDuplicate(nextTitle, nextOrg, id);

    const updated: Proposal = {
      id: existing.id,
      judulKegiatan: nextTitle,
      namaOrganisasi: nextOrg,
      penanggungJawab:
        updateProposalDto.penanggungJawab?.trim() ?? existing.penanggungJawab,
      latarBelakang:
        updateProposalDto.latarBelakang?.trim() ?? existing.latarBelakang,
      tujuan: updateProposalDto.tujuan?.trim() ?? existing.tujuan,
      tanggalKegiatan:
        updateProposalDto.tanggalKegiatan ?? existing.tanggalKegiatan,
      lokasi: updateProposalDto.lokasi?.trim() ?? existing.lokasi,
      anggaran: updateProposalDto.anggaran ?? existing.anggaran,
      status: updateProposalDto.status ?? existing.status,
      isPrioritas: updateProposalDto.isPrioritas ?? existing.isPrioritas,
      createdAt: existing.createdAt,
      updatedAt: new Date(),
    };

    const index = this.proposals.findIndex((item) => item.id === id);
    this.proposals[index] = updated;
    return updated;
  }

  remove(id: number): { message: string; deleted: Proposal } {
    const existing = this.findOne(id);
    this.proposals = this.proposals.filter((item) => item.id !== id);
    return {
      message: `Proposal "${existing.judulKegiatan}" (ID #${id}) berhasil dihapus`,
      deleted: existing,
    };
  }
}
