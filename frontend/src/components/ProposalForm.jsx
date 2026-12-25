import React, { useState } from 'react';
import { PlusCircle, RotateCcw, FileText, AlertCircle, Save, X } from 'lucide-react';
import AiDraftAssistant from './AiDraftAssistant';

const EMPTY_FORM_STATE = {
  judulKegiatan: '',
  namaOrganisasi: 'HMSE Telkom University',
  penanggungJawab: '',
  latarBelakang: '',
  tujuan: '',
  tanggalKegiatan: '',
  lokasi: '',
  anggaran: '',
  status: 'Draft',
  isPrioritas: false,
};

function mapProposalToForm(proposal) {
  if (!proposal) return { ...EMPTY_FORM_STATE };
  return {
    judulKegiatan: proposal.judulKegiatan || '',
    namaOrganisasi: proposal.namaOrganisasi || '',
    penanggungJawab: proposal.penanggungJawab || '',
    latarBelakang: proposal.latarBelakang || '',
    tujuan: proposal.tujuan || '',
    tanggalKegiatan: proposal.tanggalKegiatan || '',
    lokasi: proposal.lokasi || '',
    anggaran: proposal.anggaran !== undefined && proposal.anggaran !== null ? String(proposal.anggaran) : '',
    status: proposal.status || 'Draft',
    isPrioritas: Boolean(proposal.isPrioritas),
  };
}

export default function ProposalForm({
  onSubmitProposal,
  editingProposal = null,
  onCancelEdit,
  onUnauthorized,
}) {
  const isEditMode = Boolean(editingProposal);
  const [formData, setFormData] = useState(() => mapProposalToForm(editingProposal));
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (errors[name]) {
      setErrors((prev) => {
        const nextErrors = { ...prev };
        delete nextErrors[name];
        return nextErrors;
      });
    }
  };

  const validate = () => {
    const newErrors = {};

    if (formData.judulKegiatan.trim().length < 5) {
      newErrors.judulKegiatan = 'Judul kegiatan wajib diisi minimal 5 karakter';
    }
    if (formData.namaOrganisasi.trim().length < 3) {
      newErrors.namaOrganisasi = 'Nama organisasi wajib diisi minimal 3 karakter';
    }
    if (formData.penanggungJawab.trim().length < 3) {
      newErrors.penanggungJawab = 'Penanggung jawab wajib diisi minimal 3 karakter';
    }
    if (formData.latarBelakang.trim().length < 10) {
      newErrors.latarBelakang = 'Latar belakang wajib diisi minimal 10 karakter';
    }
    if (formData.tujuan.trim().length < 10) {
      newErrors.tujuan = 'Tujuan kegiatan wajib diisi minimal 10 karakter';
    }
    if (!formData.tanggalKegiatan) {
      newErrors.tanggalKegiatan = 'Tanggal pelaksanaan wajib dipilih';
    }
    if (formData.lokasi.trim().length < 3) {
      newErrors.lokasi = 'Lokasi pelaksanaan wajib diisi minimal 3 karakter';
    }
    if (formData.anggaran === '' || Number.isNaN(Number(formData.anggaran)) || Number(formData.anggaran) < 0) {
      newErrors.anggaran = 'Estimasi anggaran harus berupa angka 0 atau lebih';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      setSubmitFeedback({
        type: 'error',
        message: 'Mohon periksa kembali kolom yang masih kosong atau belum memenuhi batas minimal.',
      });
      return;
    }

    const payload = {
      judulKegiatan: formData.judulKegiatan.trim(),
      namaOrganisasi: formData.namaOrganisasi.trim(),
      penanggungJawab: formData.penanggungJawab.trim(),
      latarBelakang: formData.latarBelakang.trim(),
      tujuan: formData.tujuan.trim(),
      tanggalKegiatan: formData.tanggalKegiatan,
      lokasi: formData.lokasi.trim(),
      anggaran: Number(formData.anggaran),
      status: formData.status,
      isPrioritas: Boolean(formData.isPrioritas),
    };

    setIsSubmitting(true);
    setSubmitFeedback(null);

    try {
      if (onSubmitProposal) {
        await onSubmitProposal(payload, editingProposal?.id ?? null);
      }

      if (!isEditMode) {
        setFormData({ ...EMPTY_FORM_STATE });
      }
      setErrors({});
      setSubmitFeedback({
        type: 'success',
        message: isEditMode
          ? `Perubahan proposal "${payload.judulKegiatan}" berhasil disimpan ke server.`
          : `Proposal "${payload.judulKegiatan}" berhasil ditambahkan ke server.`,
      });
    } catch (error) {
      setSubmitFeedback({
        type: 'error',
        message: error?.message || 'Terjadi kesalahan saat menyimpan proposal ke server.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData(isEditMode ? mapProposalToForm(editingProposal) : { ...EMPTY_FORM_STATE });
    setErrors({});
    setSubmitFeedback(null);
  };

  const handleLoadSample = () => {
    setFormData({
      judulKegiatan: 'Telkom Informatics Olympiad & Tech Expo 2026',
      namaOrganisasi: 'HIMA S1 Informatika Telkom University',
      penanggungJawab: 'Muhammad Arya Pratama (NIM 1301230045)',
      latarBelakang:
        'Perkembangan pesat kecerdasan buatan dan rekayasa perangkat lunak menuntut mahasiswa memiliki kompetensi teknis yang kuat. Kegiatan ini menjadi wadah kompetisi dan pameran karya teknologi mahasiswa Telkom University.',
      tujuan:
        '1. Meningkatkan keterampilan pemecahan masalah dan pemrograman kompetitif mahasiswa.\n2. Memperkenalkan inovasi riset dan prototipe karya mahasiswa ke industri teknologi.\n3. Mempererat kolaborasi antarhimpunan mahasiswa rumpun School of Computing.',
      tanggalKegiatan: '2026-12-14',
      lokasi: 'Gedung Damar Auditorium & BTP Telkom University',
      anggaran: '18500000',
      status: 'Lengkap',
      isPrioritas: true,
    });
    setErrors({});
    setSubmitFeedback(null);
  };

  const handleApplyAiDraft = (result) => {
    if (!result?.draft) return;
    setFormData(mapProposalToForm(result.draft));
    setErrors({});
    setSubmitFeedback({
      type: 'success',
      message:
        'Draf AI sudah diisikan ke formulir (belum disimpan ke database). Tinjau kolom di bawah lalu klik "Tambah Proposal" untuk menyimpan.',
    });
  };

  return (
    <form onSubmit={handleSubmit} className="form-grid" noValidate>
      {!isEditMode && (
        <AiDraftAssistant
          defaultOrganization={formData.namaOrganisasi}
          onApplyDraft={handleApplyAiDraft}
          onUnauthorized={onUnauthorized}
          disabled={isSubmitting}
        />
      )}

      {isEditMode && (
        <div className="edit-mode-banner" role="status">
          <span>
            Sedang mengubah proposal <strong>#{editingProposal.id}</strong>
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCancelEdit}
            disabled={isSubmitting}
          >
            <X size={14} aria-hidden="true" />
            Batal Edit
          </button>
        </div>
      )}

      {submitFeedback && (
        <div
          className={`form-feedback-alert ${submitFeedback.type}`}
          role={submitFeedback.type === 'error' ? 'alert' : 'status'}
        >
          <AlertCircle size={16} aria-hidden="true" />
          <span>{submitFeedback.message}</span>
        </div>
      )}

      <div className="form-group">
        <label className="form-label" htmlFor="judulKegiatan">
          <span>
            Judul Program Kerja / Kegiatan<span className="form-required">*</span>
          </span>
        </label>
        <input
          id="judulKegiatan"
          name="judulKegiatan"
          type="text"
          className={`form-input ${errors.judulKegiatan ? 'has-error' : ''}`}
          placeholder="Contoh: Workshop Cloud Computing & DevOps"
          value={formData.judulKegiatan}
          onChange={handleChange}
          disabled={isSubmitting}
        />
        {errors.judulKegiatan && (
          <span className="form-error-msg">{errors.judulKegiatan}</span>
        )}
      </div>

      <div className="form-row two-cols">
        <div className="form-group">
          <label className="form-label" htmlFor="namaOrganisasi">
            <span>
              Nama Himpunan / Organisasi<span className="form-required">*</span>
            </span>
          </label>
          <input
            id="namaOrganisasi"
            name="namaOrganisasi"
            type="text"
            className={`form-input ${errors.namaOrganisasi ? 'has-error' : ''}`}
            placeholder="Contoh: HMSE Telkom University"
            value={formData.namaOrganisasi}
            onChange={handleChange}
            disabled={isSubmitting}
          />
          {errors.namaOrganisasi && (
            <span className="form-error-msg">{errors.namaOrganisasi}</span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="penanggungJawab">
            <span>
              Penanggung Jawab (PJ)<span className="form-required">*</span>
            </span>
          </label>
          <input
            id="penanggungJawab"
            name="penanggungJawab"
            type="text"
            className={`form-input ${errors.penanggungJawab ? 'has-error' : ''}`}
            placeholder="Nama & NIM Penanggung Jawab"
            value={formData.penanggungJawab}
            onChange={handleChange}
            disabled={isSubmitting}
          />
          {errors.penanggungJawab && (
            <span className="form-error-msg">{errors.penanggungJawab}</span>
          )}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="latarBelakang">
          <span>
            Latar Belakang Kegiatan<span className="form-required">*</span>
          </span>
        </label>
        <textarea
          id="latarBelakang"
          name="latarBelakang"
          className={`form-textarea ${errors.latarBelakang ? 'has-error' : ''}`}
          placeholder="Uraikan urgensi, konteks, dan landasan pelaksanaan program kerja..."
          rows={3}
          value={formData.latarBelakang}
          onChange={handleChange}
          disabled={isSubmitting}
        />
        {errors.latarBelakang && (
          <span className="form-error-msg">{errors.latarBelakang}</span>
        )}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="tujuan">
          <span>
            Tujuan Kegiatan<span className="form-required">*</span>
          </span>
        </label>
        <textarea
          id="tujuan"
          name="tujuan"
          className={`form-textarea ${errors.tujuan ? 'has-error' : ''}`}
          placeholder="Tuliskan poin-poin target dan luaran yang ingin dicapai..."
          rows={3}
          value={formData.tujuan}
          onChange={handleChange}
          disabled={isSubmitting}
        />
        {errors.tujuan && <span className="form-error-msg">{errors.tujuan}</span>}
      </div>

      <div className="form-row two-cols">
        <div className="form-group">
          <label className="form-label" htmlFor="tanggalKegiatan">
            <span>
              Tanggal Pelaksanaan<span className="form-required">*</span>
            </span>
          </label>
          <input
            id="tanggalKegiatan"
            name="tanggalKegiatan"
            type="date"
            className={`form-input ${errors.tanggalKegiatan ? 'has-error' : ''}`}
            value={formData.tanggalKegiatan}
            onChange={handleChange}
            disabled={isSubmitting}
          />
          {errors.tanggalKegiatan && (
            <span className="form-error-msg">{errors.tanggalKegiatan}</span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="lokasi">
            <span>
              Lokasi Pelaksanaan<span className="form-required">*</span>
            </span>
          </label>
          <input
            id="lokasi"
            name="lokasi"
            type="text"
            className={`form-input ${errors.lokasi ? 'has-error' : ''}`}
            placeholder="Contoh: Gedung Pelangi / Zoom Meeting"
            value={formData.lokasi}
            onChange={handleChange}
            disabled={isSubmitting}
          />
          {errors.lokasi && <span className="form-error-msg">{errors.lokasi}</span>}
        </div>
      </div>

      <div className="form-row two-cols">
        <div className="form-group">
          <label className="form-label" htmlFor="anggaran">
            <span>
              Perkiraan Anggaran (Rp)<span className="form-required">*</span>
            </span>
          </label>
          <input
            id="anggaran"
            name="anggaran"
            type="number"
            min="0"
            step="50000"
            className={`form-input ${errors.anggaran ? 'has-error' : ''}`}
            placeholder="Contoh: 7500000"
            value={formData.anggaran}
            onChange={handleChange}
            disabled={isSubmitting}
          />
          {errors.anggaran && (
            <span className="form-error-msg">{errors.anggaran}</span>
          )}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="status">
            <span>Status Proposal</span>
          </label>
          <select
            id="status"
            name="status"
            className="form-select"
            value={formData.status}
            onChange={handleChange}
            disabled={isSubmitting}
          >
            <option value="Draft">Draft (Dalam Penyusunan)</option>
            <option value="Lengkap">Lengkap (Siap Cetak / Ajukan)</option>
          </select>
        </div>
      </div>

      <label className="checkbox-row" htmlFor="isPrioritas">
        <input
          id="isPrioritas"
          name="isPrioritas"
          type="checkbox"
          checked={formData.isPrioritas}
          onChange={handleChange}
          disabled={isSubmitting}
        />
        <span>Tandai sebagai program kerja prioritas himpunan</span>
      </label>

      <div className="form-actions">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {!isEditMode && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLoadSample}
              disabled={isSubmitting}
              title="Muat contoh format proposal Telkom University"
            >
              <FileText size={14} aria-hidden="true" />
              Muat Contoh
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleReset}
            disabled={isSubmitting}
            title="Reset formulir"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset
          </button>
        </div>

        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isEditMode ? (
            <Save size={16} aria-hidden="true" />
          ) : (
            <PlusCircle size={16} aria-hidden="true" />
          )}
          {isSubmitting
            ? 'Menyimpan...'
            : isEditMode
              ? 'Simpan Perubahan'
              : 'Tambah Proposal'}
        </button>
      </div>
    </form>
  );
}
