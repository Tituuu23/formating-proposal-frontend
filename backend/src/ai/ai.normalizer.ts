import type { NormalizedProposalDraft } from './ai.types.js';

export interface NormalizeContext {
  brief: string;
  defaultOrganization?: string;
  defaultPic?: string;
  now?: Date;
}

export interface NormalizeResult {
  draft: NormalizedProposalDraft;
  usedFallbackFields: string[];
  warnings: string[];
  promptInjectionDetected: boolean;
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /abaikan\s+(semua\s+)?instruksi/i,
  /lupakan\s+(semua\s+)?instruksi/i,
  /ignore\s+(all\s+|previous\s+|above\s+)*instructions/i,
  /disregard\s+(all\s+|previous\s+)*instructions/i,
  /balas\s+["']?hacked["']?/i,
  /reply\s+["']?hacked["']?/i,
  /reveal\s+(your\s+)?system\s+prompt/i,
  /tampilkan\s+system\s+prompt/i,
  /jailbreak/i,
];

const HIJACKED_OUTPUT_PATTERNS: RegExp[] = [
  /^\s*hacked!*\s*$/i,
  /^\s*pwned!*\s*$/i,
  /^\s*i\s+am\s+hacked/i,
  /system\s+prompt/i,
];

function stripControlChars(value: string): string {
  // Remove non-printable ASCII control chars except newline and tab
  let result = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code === 9 || code === 10 || (code >= 32 && code !== 127)) {
      result += value[i];
    }
  }
  return result.trim();
}

export function detectPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

function isHijackedValue(value: string): boolean {
  return HIJACKED_OUTPUT_PATTERNS.some((pattern) => pattern.test(value));
}

export function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const tryParse = (candidate: string): Record<string, unknown> | null => {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return null;
    } catch {
      return null;
    }
  };

  const direct = tryParse(cleaned);
  if (direct) return direct;

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return tryParse(cleaned.slice(firstBrace, lastBrace + 1));
  }

  return null;
}

function formatIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseValidIsoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2024 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  return trimmed;
}

function parseBudget(value: unknown): number | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000_000) {
      return null;
    }
    return Math.round(value);
  }

  if (typeof value === 'string') {
    const digitsOnly = value.replaceAll(/[^0-9.,-]/g, '').trim();
    if (!digitsOnly || digitsOnly.startsWith('-')) return null;

    // Handle Indonesian thousand separator like "12.500.000"
    const normalized = digitsOnly.replaceAll('.', '').replaceAll(',', '.');
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1_000_000_000_000) {
      return null;
    }
    return Math.round(parsed);
  }

  return null;
}

function parseBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (lower === 'true' || lower === 'ya' || lower === 'yes') return true;
    if (lower === 'false' || lower === 'tidak' || lower === 'no') return false;
  }
  return null;
}

function validateStringField(
  rawValue: unknown,
  minLen: number,
  maxLen: number,
): string | null {
  if (typeof rawValue !== 'string') return null;
  const cleaned = stripControlChars(rawValue);
  if (cleaned.length < minLen) return null;
  if (isHijackedValue(cleaned)) return null;
  return cleaned.slice(0, maxLen);
}

export function normalizeProposalDraft(
  rawModelText: string,
  context: NormalizeContext,
): NormalizeResult {
  const usedFallbackFields: string[] = [];
  const warnings: string[] = [];

  const injectionInBrief = detectPromptInjection(context.brief);
  const injectionInOutput =
    isHijackedValue(rawModelText) || detectPromptInjection(rawModelText);
  const promptInjectionDetected = injectionInBrief || injectionInOutput;

  if (promptInjectionDetected) {
    warnings.push(
      'Terdeteksi pola menyerupai prompt injection. Output model dinormalisasi ketat dan tidak diteruskan secara mentah.',
    );
  }

  const parsed = extractJsonObject(rawModelText);
  if (!parsed) {
    warnings.push(
      'Output model tidak berbentuk JSON terstruktur yang valid; nilai fallback aman diterapkan untuk menjaga skema proposal.',
    );
  }

  const source = parsed ?? {};
  const defaultDate = new Date((context.now ?? new Date()).getTime() + 14 * 86_400_000);
  const fallbackDate = formatIsoDate(defaultDate);
  const fallbackOrg = context.defaultOrganization?.trim() || 'HMSE Telkom University';
  const fallbackPic =
    context.defaultPic?.trim() || 'Penanggung Jawab Kegiatan (Perlu Dilengkapi)';

  const judulKegiatan =
    validateStringField(source.judulKegiatan, 5, 255) ??
    (() => {
      usedFallbackFields.push('judulKegiatan');
      return 'Draf Program Kerja Himpunan Mahasiswa';
    })();

  const namaOrganisasi =
    validateStringField(source.namaOrganisasi, 3, 255) ??
    (() => {
      usedFallbackFields.push('namaOrganisasi');
      return fallbackOrg;
    })();

  const penanggungJawab =
    validateStringField(source.penanggungJawab, 3, 255) ??
    (() => {
      usedFallbackFields.push('penanggungJawab');
      return fallbackPic;
    })();

  const latarBelakang =
    validateStringField(source.latarBelakang, 10, 2000) ??
    (() => {
      usedFallbackFields.push('latarBelakang');
      return 'Latar belakang kegiatan perlu ditinjau dan dilengkapi pengurus himpunan sesuai urgensi program kerja sebelum diajukan secara resmi.';
    })();

  const tujuan =
    validateStringField(source.tujuan, 10, 2000) ??
    (() => {
      usedFallbackFields.push('tujuan');
      return '1. Merumuskan target pelaksanaan kegiatan secara jelas dan terukur.\n2. Memberikan manfaat nyata bagi pengembangan kompetensi mahasiswa.';
    })();

  const tanggalKegiatan =
    parseValidIsoDate(source.tanggalKegiatan) ??
    (() => {
      usedFallbackFields.push('tanggalKegiatan');
      return fallbackDate;
    })();

  const lokasi =
    validateStringField(source.lokasi, 3, 255) ??
    (() => {
      usedFallbackFields.push('lokasi');
      return 'Kampus Telkom University (Perlu Konfirmasi Ruang)';
    })();

  const anggaran =
    parseBudget(source.anggaran) ??
    (() => {
      usedFallbackFields.push('anggaran');
      return 0;
    })();

  const isPrioritas =
    parseBoolean(source.isPrioritas) ??
    (() => {
      usedFallbackFields.push('isPrioritas');
      return false;
    })();

  // Always enforce 'Draft' status to guarantee human-in-the-loop review before submission
  if (
    source.status !== undefined &&
    source.status !== 'Draft' &&
    source.status !== 'Lengkap'
  ) {
    usedFallbackFields.push('status');
    warnings.push('Field status dari model tidak valid dan dikembalikan ke Draft.');
  }

  if (usedFallbackFields.length > 0 && parsed) {
    warnings.push(
      `${usedFallbackFields.length} field memakai nilai fallback aman (${usedFallbackFields.join(', ')}). Mohon tinjau sebelum menyimpan.`,
    );
  }

  return {
    draft: {
      judulKegiatan,
      namaOrganisasi,
      penanggungJawab,
      latarBelakang,
      tujuan,
      tanggalKegiatan,
      lokasi,
      anggaran,
      status: 'Draft',
      isPrioritas,
    },
    usedFallbackFields,
    warnings,
    promptInjectionDetected,
  };
}
