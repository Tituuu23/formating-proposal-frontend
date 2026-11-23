import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import type { ProposalStatus } from '../entities/proposal.entity.js';

export class CreateProposalDto {
  @IsString({ message: 'Judul kegiatan harus berupa teks' })
  @IsNotEmpty({ message: 'Judul kegiatan wajib diisi' })
  @MinLength(5, { message: 'Judul kegiatan minimal 5 karakter' })
  judulKegiatan: string;

  @IsString({ message: 'Nama organisasi harus berupa teks' })
  @IsNotEmpty({ message: 'Nama organisasi wajib diisi' })
  @MinLength(3, { message: 'Nama organisasi minimal 3 karakter' })
  namaOrganisasi: string;

  @IsString({ message: 'Penanggung jawab harus berupa teks' })
  @IsNotEmpty({ message: 'Penanggung jawab wajib diisi' })
  @MinLength(3, { message: 'Penanggung jawab minimal 3 karakter' })
  penanggungJawab: string;

  @IsString({ message: 'Latar belakang harus berupa teks' })
  @IsNotEmpty({ message: 'Latar belakang wajib diisi' })
  @MinLength(10, { message: 'Latar belakang minimal 10 karakter' })
  latarBelakang: string;

  @IsString({ message: 'Tujuan kegiatan harus berupa teks' })
  @IsNotEmpty({ message: 'Tujuan kegiatan wajib diisi' })
  @MinLength(10, { message: 'Tujuan kegiatan minimal 10 karakter' })
  tujuan: string;

  @IsDateString(
    {},
    { message: 'Tanggal kegiatan harus menggunakan format tanggal ISO (YYYY-MM-DD)' },
  )
  tanggalKegiatan: string;

  @IsString({ message: 'Lokasi harus berupa teks' })
  @IsNotEmpty({ message: 'Lokasi pelaksanaan wajib diisi' })
  @MinLength(3, { message: 'Lokasi pelaksanaan minimal 3 karakter' })
  lokasi: string;

  @Type(() => Number)
  @IsNumber({}, { message: 'Anggaran harus berupa angka' })
  @Min(0, { message: 'Anggaran tidak boleh bernilai negatif' })
  anggaran: number;

  @IsOptional()
  @IsIn(['Draft', 'Lengkap'], {
    message: 'Status proposal harus bernilai Draft atau Lengkap',
  })
  status?: ProposalStatus;

  @IsOptional()
  @IsBoolean({ message: 'isPrioritas harus berupa nilai boolean' })
  isPrioritas?: boolean;
}
