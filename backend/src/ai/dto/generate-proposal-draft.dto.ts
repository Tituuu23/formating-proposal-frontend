import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class GenerateProposalDraftDto {
  @IsString({ message: 'Deskripsi ide kegiatan harus berupa teks' })
  @IsNotEmpty({ message: 'Deskripsi ide kegiatan wajib diisi' })
  @MinLength(10, {
    message: 'Deskripsi ide kegiatan minimal 10 karakter agar AI dapat menyusun draf',
  })
  @MaxLength(1500, {
    message: 'Deskripsi ide kegiatan maksimal 1500 karakter',
  })
  brief: string;

  @IsOptional()
  @IsString({ message: 'Nama organisasi harus berupa teks' })
  @MinLength(3, { message: 'Nama organisasi minimal 3 karakter' })
  @MaxLength(150, { message: 'Nama organisasi maksimal 150 karakter' })
  namaOrganisasi?: string;
}
