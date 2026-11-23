import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProposalsService } from './proposals.service.js';

describe('ProposalsService', () => {
  let service: ProposalsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProposalsService],
    }).compile();

    service = module.get<ProposalsService>(ProposalsService);
  });

  it('should return seeded proposals on findAll', () => {
    const list = service.findAll();
    expect(list.length).toBeGreaterThanOrEqual(2);
  });

  it('should create, findOne, update, and remove a proposal', () => {
    const created = service.create({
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
    });

    expect(created.id).toBe(3);
    expect(service.findOne(created.id).judulKegiatan).toBe(
      'Workshop Cloud & DevOps Telkom 2026',
    );

    const updated = service.update(created.id, {
      status: 'Lengkap',
      anggaran: 7200000,
    });
    expect(updated.status).toBe('Lengkap');
    expect(updated.anggaran).toBe(7200000);

    const removed = service.remove(created.id);
    expect(removed.deleted.id).toBe(created.id);
    expect(() => service.findOne(created.id)).toThrow(NotFoundException);
  });

  it('should throw ConflictException on duplicate title and organization', () => {
    expect(() =>
      service.create({
        judulKegiatan: 'TechFest Telkom 2026: AI & Robotics Exhibition',
        namaOrganisasi: 'HIMA S1 Informatika Telkom University',
        penanggungJawab: 'Dimas Rizky',
        latarBelakang: 'Latar belakang duplikat untuk pengujian conflict exception.',
        tujuan: 'Tujuan duplikat untuk memastikan validasi konflik berjalan.',
        tanggalKegiatan: '2026-11-25',
        lokasi: 'Auditorium Damar',
        anggaran: 1000000,
      }),
    ).toThrow(ConflictException);
  });

  it('should throw NotFoundException when ID does not exist', () => {
    expect(() => service.findOne(999)).toThrow(NotFoundException);
    expect(() => service.remove(999)).toThrow(NotFoundException);
  });

  it('should throw BadRequestException when updating with empty body', () => {
    expect(() => service.update(1, {})).toThrow(BadRequestException);
  });
});
