import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString({ message: 'Nama lengkap harus berupa teks' })
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi' })
  @MinLength(3, { message: 'Nama lengkap minimal 3 karakter' })
  @MaxLength(120, { message: 'Nama lengkap maksimal 120 karakter' })
  name: string;

  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(180, { message: 'Email maksimal 180 karakter' })
  email: string;

  @IsString({ message: 'Password harus berupa teks' })
  @MinLength(8, { message: 'Password minimal 8 karakter' })
  @MaxLength(72, { message: 'Password maksimal 72 karakter' })
  password: string;

  @IsOptional()
  @IsString({ message: 'Nama organisasi harus berupa teks' })
  @MinLength(3, { message: 'Nama organisasi minimal 3 karakter' })
  @MaxLength(150, { message: 'Nama organisasi maksimal 150 karakter' })
  organization?: string;
}
