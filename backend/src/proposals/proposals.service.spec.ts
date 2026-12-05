import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { Proposal } from './entities/proposal.entity.js';
import { ProposalsService } from './proposals.service.js';

const SAMPLE_PROPOSALS: Proposal[] = [
  {
    id: 1,
    judulKegiatan: 'TechFest Telkom 2026: AI & Robotics Exhibition',
    namaOrganisasi: 'HIMA S1 Informatika Telkom University',
    penanggungJawab: 'Dimas Rizky Ramadhan (NIM 1301223049)',
    latarBelakang:
      'Perkembangan pesat kecerdasan buatan dan otomasi robotika menuntut mahasiswa memiliki daya saing global.',
    tujuan: '1. Menyelenggarakan kompetisi inovasi AI tingkat nasional.',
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
      'Transisi kepengurusan memerlukan pembinaan kepemimpinan dan manajemen organisasi.',
    tujuan: '1. Membangun sinergi dan solidaritas antardivisi kepengurusan.',
    tanggalKegiatan: '2026-12-05',
    lokasi: 'Ruang Multimedia Gedung Tokong Nanas (GKU) & Zoom',
    anggaran: 8500000,
    status: 'Draft',
    isPrioritas: false,
    createdAt: new Date('2026-10-24T08:00:00.000Z'),
    updatedAt: new Date('2026-10-24T08:00:00.000Z'),
  },
];

describe('ProposalsService', () => {
  let service: ProposalsService;
  let prismaMock: {
    proposal: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
      aggregate: ReturnType<typeof vi.fn>;
      groupBy: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    prismaMock = {
      proposal: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        count: vi.fn(),
        aggregate: vi.fn(),
        groupBy: vi.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProposalsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<ProposalsService>(ProposalsService);
  });

  it('should query proposals with Prisma where filters on findAll', async () => {
    prismaMock.proposal.findMany.mockResolvedValue([SAMPLE_PROPOSALS[0]]);

    const list = await service.findAll('Lengkap', 'TechFest');

    expect(list).toHaveLength(1);
    expect(prismaMock.proposal.findMany).toHaveBeenCalledWith({
      where: {
        status: 'Lengkap',
        OR: [
          { judulKegiatan: { contains: 'TechFest', mode: 'insensitive' } },
          { namaOrganisasi: { contains: 'TechFest', mode: 'insensitive' } },
          { penanggungJawab: { contains: 'TechFest', mode: 'insensitive' } },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  });

  it('should return empty array for unrecognized status filter without querying', async () => {
    const list = await service.findAll('Disetujui');
    expect(list).toEqual([]);
    expect(prismaMock.proposal.findMany).not.toHaveBeenCalled();
  });

  it('should create, findOne, update, and remove a proposal via Prisma', async () => {
    const createdRecord: Proposal = {
      id: 3,
      judulKegiatan: 'Workshop Cloud & DevOps Telkom 2026',
      namaOrganisasi: 'HMSE Telkom University',
      penanggungJawab: 'Raka Pratama (NIM 1301230101)',
      latarBelakang:
        'Kebutuhan pemahaman arsitektur cloud dan CI/CD semakin tinggi di kalangan mahasiswa rekayasa perangkat lunak.',
      tujuan:
        'Membekali mahasiswa keterampilan deployment aplikasi modern dengan Docker dan pipeline otomatis.',
      tanggalKegiatan: '2026-12-18',
      lokasi: 'Gedung TULT Ruang 0704',
      anggaran: 6500000,
      status: 'Draft',
      isPrioritas: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const updatedRecord: Proposal = {
      id: createdRecord.id,
      judulKegiatan: createdRecord.judulKegiatan,
      namaOrganisasi: createdRecord.namaOrganisasi,
      penanggungJawab: createdRecord.penanggungJawab,
      latarBelakang: createdRecord.latarBelakang,
      tujuan: createdRecord.tujuan,
      tanggalKegiatan: createdRecord.tanggalKegiatan,
      lokasi: createdRecord.lokasi,
      anggaran: 7200000,
      status: 'Lengkap',
      isPrioritas: createdRecord.isPrioritas,
      createdAt: createdRecord.createdAt,
      updatedAt: createdRecord.updatedAt,
    };

    prismaMock.proposal.findFirst.mockResolvedValue(null);
    prismaMock.proposal.create.mockResolvedValue(createdRecord);
    prismaMock.proposal.findUnique.mockResolvedValue(createdRecord);
    prismaMock.proposal.update.mockResolvedValue(updatedRecord);
    prismaMock.proposal.delete.mockResolvedValue(updatedRecord);

    const created = await service.create({
      judulKegiatan: createdRecord.judulKegiatan,
      namaOrganisasi: createdRecord.namaOrganisasi,
      penanggungJawab: createdRecord.penanggungJawab,
      latarBelakang: createdRecord.latarBelakang,
      tujuan: createdRecord.tujuan,
      tanggalKegiatan: createdRecord.tanggalKegiatan,
      lokasi: createdRecord.lokasi,
      anggaran: createdRecord.anggaran,
      status: 'Draft',
      isPrioritas: true,
    });

    expect(created.id).toBe(3);
    expect((await service.findOne(3)).judulKegiatan).toBe(
      'Workshop Cloud & DevOps Telkom 2026',
    );

    const updated = await service.update(3, {
      status: 'Lengkap',
      anggaran: 7200000,
    });
    expect(updated.status).toBe('Lengkap');
    expect(updated.anggaran).toBe(7200000);

    const removed = await service.remove(3);
    expect(removed.deleted.id).toBe(3);
  });

  it('should throw ConflictException on duplicate title and organization', async () => {
    prismaMock.proposal.findFirst.mockResolvedValue({ id: 1 });

    await expect(
      service.create({
        judulKegiatan: 'TechFest Telkom 2026: AI & Robotics Exhibition',
        namaOrganisasi: 'HIMA S1 Informatika Telkom University',
        penanggungJawab: 'Dimas Rizky',
        latarBelakang:
          'Latar belakang duplikat untuk pengujian conflict exception.',
        tujuan: 'Tujuan duplikat untuk memastikan validasi konflik berjalan.',
        tanggalKegiatan: '2026-11-25',
        lokasi: 'Auditorium Damar',
        anggaran: 1000000,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should throw NotFoundException when ID does not exist', async () => {
    prismaMock.proposal.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    await expect(service.remove(999)).rejects.toThrow(NotFoundException);
  });

  it('should throw BadRequestException when updating with empty body', async () => {
    prismaMock.proposal.findUnique.mockResolvedValue(SAMPLE_PROPOSALS[0]);

    await expect(service.update(1, {})).rejects.toThrow(BadRequestException);
  });

  it('should aggregate proposal stats using count, aggregate, and groupBy', async () => {
    prismaMock.proposal.count
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1);
    prismaMock.proposal.aggregate.mockResolvedValue({
      _sum: { anggaran: 23500000 },
      _avg: { anggaran: 11750000 },
      _max: { anggaran: 15000000 },
      _min: { anggaran: 8500000 },
    });
    prismaMock.proposal.groupBy.mockResolvedValue([
      {
        namaOrganisasi: 'HIMA S1 Informatika Telkom University',
        _count: { _all: 1 },
        _sum: { anggaran: 15000000 },
      },
    ]);

    const stats = await service.getStats();
    expect(stats.totalProposals).toBe(2);
    expect(stats.draftCount).toBe(1);
    expect(stats.lengkapCount).toBe(1);
    expect(stats.prioritasCount).toBe(1);
    expect(stats.totalAnggaran).toBe(23500000);
    expect(stats.byOrganisasi).toHaveLength(1);
  });
});
