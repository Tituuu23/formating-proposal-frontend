import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { generateAiProposalDraft } from '../services/proposalsApi';

const SAMPLE_BRIEF =
  'Workshop Keamanan Siber & Web Security untuk mahasiswa baru Informatika pada 20 Januari 2027 di Gedung TULT Ruang 0702, perkiraan anggaran 9500000, penanggung jawab Nadia Aulia Rahman (NIM 1301230088), termasuk proker prioritas.';

export default function AiDraftAssistant({
  defaultOrganization,
  onApplyDraft,
  onUnauthorized,
  disabled = false,
}) {
  const [brief, setBrief] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [aiMeta, setAiMeta] = useState(null);

  const handleGenerate = async () => {
    setAiError(null);

    if (brief.trim().length < 10) {
      setAiError('Tuliskan ide kegiatan minimal 10 karakter sebelum meminta draf AI.');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateAiProposalDraft({
        brief: brief.trim(),
        namaOrganisasi: defaultOrganization?.trim() || undefined,
      });

      setAiMeta(result.meta);
      if (onApplyDraft) {
        onApplyDraft(result);
      }
    } catch (error) {
      if (error?.statusCode === 401 && onUnauthorized) {
        onUnauthorized();
        return;
      }
      setAiMeta(null);
      setAiError(
        error?.message ||
          'Layanan AI gagal menyusun draf. Periksa koneksi atau konfigurasi API key di backend.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="ai-assistant-box" aria-labelledby="ai-assistant-title">
      <div className="ai-assistant-header">
        <div className="ai-assistant-title-row">
          <Sparkles size={16} aria-hidden="true" />
          <strong id="ai-assistant-title">Asisten Draf AI (Human-in-the-Loop)</strong>
        </div>
        <span className="ai-hitl-pill">Hanya Draf · Wajib Tinjau</span>
      </div>

      <p className="ai-assistant-desc">
        Tuliskan catatan bebas kegiatan Anda. AI hanya mengisi kolom formulir di bawah sebagai draf dan <strong>tidak</strong> menyimpan otomatis ke database sebelum Anda menekan <strong>Tambah Proposal</strong>.
      </p>

      <div className="form-group">
        <label className="form-label" htmlFor="aiBriefInput">
          <span>Catatan / Ide Kegiatan Bebas</span>
          <span className="ai-char-counter">{brief.length}/1500</span>
        </label>
        <textarea
          id="aiBriefInput"
          name="aiBriefInput"
          className="form-textarea"
          rows={3}
          maxLength={1500}
          placeholder="Contoh: Seminar AI & Robotics untuk maba Informatika tanggal 15 Februari 2027 di Auditorium Damar, dana 12 juta, PJ Budi Santoso..."
          value={brief}
          onChange={(e) => {
            setBrief(e.target.value);
            if (aiError) setAiError(null);
          }}
          disabled={disabled || isGenerating}
        />
      </div>

      <div className="ai-assistant-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setBrief(SAMPLE_BRIEF);
            setAiError(null);
          }}
          disabled={disabled || isGenerating}
        >
          Isi Contoh Ide
        </button>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={handleGenerate}
          disabled={disabled || isGenerating}
        >
          <Sparkles size={14} aria-hidden="true" />
          {isGenerating ? 'Menyusun Draf AI...' : 'Buat Draf dengan AI'}
        </button>
      </div>

      {aiError && (
        <div className="form-feedback-alert error" role="alert" style={{ marginTop: '0.75rem' }}>
          <AlertCircle size={16} aria-hidden="true" />
          <span>{aiError}</span>
        </div>
      )}

      {aiMeta && (
        <div className="ai-hitl-status" role="status">
          <div className="ai-hitl-banner">
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>
              Draf dari AI (<code>{aiMeta.provider}/{aiMeta.model}</code>) telah mengisi formulir di bawah. Silakan periksa &amp; sunting semua kolom, lalu klik <strong>Tambah Proposal</strong> untuk menyimpan ke PostgreSQL.
            </span>
          </div>

          {aiMeta.promptInjectionDetected && (
            <div className="ai-warning-box danger" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <span>
                Pola menyerupai <strong>prompt injection</strong> terdeteksi. Output model tidak diteruskan mentah melainkan dinormalisasi ke skema draf yang valid.
              </span>
            </div>
          )}

          {aiMeta.warnings && aiMeta.warnings.length > 0 && (
            <div className="ai-warning-box">
              <AlertTriangle size={15} aria-hidden="true" />
              <div>
                {aiMeta.warnings.map((warning, idx) => (
                  <div key={idx}>{warning}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
