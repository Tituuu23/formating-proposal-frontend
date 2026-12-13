import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient, ProposalStatus } from '@prisma/client';

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 12;

const INITIAL_USERS = [
  {
    name: 'Dimas Rizky Ramadhan',
    email: 'admin@prokerflow.telkom.ac.id',
    organization: 'HIMA S1 Informatika Telkom University',
    password: process.env.SEED_DEMO_PASSWORD || 'ProkerFlow2026!',
  },
];

const INITIAL_PROPOSALS = [
  {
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
    status: ProposalStatus.Lengkap,
    isPrioritas: true,
  },
  {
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
    status: ProposalStatus.Draft,
    isPrioritas: false,
  },
];

async function main() {
  for (const user of INITIAL_USERS) {
    const existingUser = await prisma.user.findUnique({
      where: { email: user.email.toLowerCase() },
      select: { id: true },
    });

    if (!existingUser) {
      const passwordHash = await bcrypt.hash(user.password, BCRYPT_ROUNDS);
      await prisma.user.create({
        data: {
          name: user.name,
          email: user.email.toLowerCase(),
          organization: user.organization,
          passwordHash,
        },
      });
    }
  }

  for (const proposal of INITIAL_PROPOSALS) {
    const existing = await prisma.proposal.findFirst({
      where: {
        judulKegiatan: { equals: proposal.judulKegiatan, mode: 'insensitive' },
        namaOrganisasi: { equals: proposal.namaOrganisasi, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (!existing) {
      await prisma.proposal.create({ data: proposal });
    }
  }

  const [totalUsers, totalProposals] = await Promise.all([
    prisma.user.count(),
    prisma.proposal.count(),
  ]);
  console.log(
    `Seed selesai. Total users: ${totalUsers}, total proposals: ${totalProposals}`,
  );
}

main()
  .catch((error) => {
    console.error('Gagal menjalankan seed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
