import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProposalStatus as PrismaProposalStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProposalDto } from './dto/create-proposal.dto.js';
import { UpdateProposalDto } from './dto/update-proposal.dto.js';
import { Proposal, type ProposalStatus } from './entities/proposal.entity.js';

export interface ProposalOrganizationStat {
  namaOrganisasi: string;
  jumlahProposal: number;
  totalAnggaran: number;
}

export interface ProposalStats {
  totalProposals: number;
  draftCount: number;
  lengkapCount: number;
  prioritasCount: number;
  totalAnggaran: number;
  rataRataAnggaran: number;
  anggaranTertinggi: number;
  anggaranTerendah: number;
  byOrganisasi: ProposalOrganizationStat[];
}

@Injectable()
export class ProposalsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseStatusFilter(status?: string): PrismaProposalStatus | null | 'INVALID' {
    if (!status || status.trim() === '' || status.trim().toUpperCase() === 'ALL') {
      return null;
    }

    const normalized = status.trim().toLowerCase();
    if (normalized === 'draft') {
      return PrismaProposalStatus.Draft;
    }
    if (normalized === 'lengkap') {
      return PrismaProposalStatus.Lengkap;
    }
    return 'INVALID';
  }

  private parseBooleanFilter(value?: string): boolean | null | 'INVALID' {
    if (value === undefined || value.trim() === '') {
      return null;
    }

    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') {
      return true;
    }
    if (normalized === 'false' || normalized === '0') {
      return false;
    }
    return 'INVALID';
  }

  private async assertNoDuplicate(
    judulKegiatan: string,
    namaOrganisasi: string,
    excludeId?: number,
  ): Promise<void> {
    const trimmedTitle = judulKegiatan.trim();
    const trimmedOrg = namaOrganisasi.trim();

    const duplicate = await this.prisma.proposal.findFirst({
      where: {
        ...(excludeId !== undefined ? { id: { not: excludeId } } : {}),
        judulKegiatan: { equals: trimmedTitle, mode: 'insensitive' },
        namaOrganisasi: { equals: trimmedOrg, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        `Proposal dengan judul "${trimmedTitle}" untuk organisasi "${trimmedOrg}" sudah terdaftar (ID #${duplicate.id})`,
      );
    }
  }

  async create(createProposalDto: CreateProposalDto): Promise<Proposal> {
    await this.assertNoDuplicate(
      createProposalDto.judulKegiatan,
      createProposalDto.namaOrganisasi,
    );

    const status: ProposalStatus = createProposalDto.status ?? 'Draft';

    return this.prisma.proposal.create({
      data: {
        judulKegiatan: createProposalDto.judulKegiatan.trim(),
        namaOrganisasi: createProposalDto.namaOrganisasi.trim(),
        penanggungJawab: createProposalDto.penanggungJawab.trim(),
        latarBelakang: createProposalDto.latarBelakang.trim(),
        tujuan: createProposalDto.tujuan.trim(),
        tanggalKegiatan: createProposalDto.tanggalKegiatan,
        lokasi: createProposalDto.lokasi.trim(),
        anggaran: createProposalDto.anggaran,
        status,
        isPrioritas: createProposalDto.isPrioritas ?? false,
      },
    });
  }

  async findAll(status?: string, search?: string): Promise<Proposal[]> {
    const parsedStatus = this.parseStatusFilter(status);
    if (parsedStatus === 'INVALID') {
      return [];
    }

    const where: Prisma.ProposalWhereInput = {};

    if (parsedStatus) {
      where.status = parsedStatus;
    }

    if (search && search.trim()) {
      const keyword = search.trim();
      where.OR = [
        { judulKegiatan: { contains: keyword, mode: 'insensitive' } },
        { namaOrganisasi: { contains: keyword, mode: 'insensitive' } },
        { penanggungJawab: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    return this.prisma.proposal.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  async findOne(id: number): Promise<Proposal> {
    const proposal = await this.prisma.proposal.findUnique({
      where: { id },
    });

    if (!proposal) {
      throw new NotFoundException(`Proposal dengan ID ${id} tidak ditemukan`);
    }

    return proposal;
  }

  async update(
    id: number,
    updateProposalDto: UpdateProposalDto,
  ): Promise<Proposal> {
    const existing = await this.findOne(id);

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

    await this.assertNoDuplicate(nextTitle, nextOrg, id);

    return this.prisma.proposal.update({
      where: { id },
      data: {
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
      },
    });
  }

  async remove(id: number): Promise<{ message: string; deleted: Proposal }> {
    const existing = await this.findOne(id);
    const deleted = await this.prisma.proposal.delete({
      where: { id },
    });

    return {
      message: `Proposal "${existing.judulKegiatan}" (ID #${id}) berhasil dihapus`,
      deleted,
    };
  }

  async getStats(status?: string, isPrioritas?: string): Promise<ProposalStats> {
    const parsedStatus = this.parseStatusFilter(status);
    const parsedPriority = this.parseBooleanFilter(isPrioritas);

    if (parsedStatus === 'INVALID') {
      throw new BadRequestException(
        'Parameter status harus bernilai Draft, Lengkap, atau ALL',
      );
    }

    if (parsedPriority === 'INVALID') {
      throw new BadRequestException(
        'Parameter isPrioritas harus bernilai true atau false',
      );
    }

    const where: Prisma.ProposalWhereInput = {};
    if (parsedStatus) {
      where.status = parsedStatus;
    }
    if (parsedPriority !== null) {
      where.isPrioritas = parsedPriority;
    }

    const [
      totalProposals,
      draftCount,
      lengkapCount,
      prioritasCount,
      budgetAggregate,
      groupedByOrg,
    ] = await Promise.all([
      this.prisma.proposal.count({ where }),
      this.prisma.proposal.count({
        where: { ...where, status: PrismaProposalStatus.Draft },
      }),
      this.prisma.proposal.count({
        where: { ...where, status: PrismaProposalStatus.Lengkap },
      }),
      this.prisma.proposal.count({
        where: { ...where, isPrioritas: true },
      }),
      this.prisma.proposal.aggregate({
        where,
        _sum: { anggaran: true },
        _avg: { anggaran: true },
        _max: { anggaran: true },
        _min: { anggaran: true },
      }),
      this.prisma.proposal.groupBy({
        by: ['namaOrganisasi'],
        where,
        _count: { _all: true },
        _sum: { anggaran: true },
        orderBy: { _count: { id: 'desc' } },
      }),
    ]);

    return {
      totalProposals,
      draftCount,
      lengkapCount,
      prioritasCount,
      totalAnggaran: budgetAggregate._sum.anggaran ?? 0,
      rataRataAnggaran: Math.round(budgetAggregate._avg.anggaran ?? 0),
      anggaranTertinggi: budgetAggregate._max.anggaran ?? 0,
      anggaranTerendah: budgetAggregate._min.anggaran ?? 0,
      byOrganisasi: groupedByOrg.map((item) => ({
        namaOrganisasi: item.namaOrganisasi,
        jumlahProposal: item._count._all,
        totalAnggaran: item._sum.anggaran ?? 0,
      })),
    };
  }
}
