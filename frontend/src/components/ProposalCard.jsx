import React from 'react';
import {
  Calendar,
  MapPin,
  User,
  Eye,
  Pencil,
  Trash2,
  Coins,
  Building2,
} from 'lucide-react';

export default function ProposalCard({
  proposal,
  onPreview,
  onEdit,
  onDelete,
  isEditing = false,
  isDeleting = false,
}) {
  if (!proposal) return null;

  const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(number || 0);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      const date = new Date(dateStr);
      if (Number.isNaN(date.getTime())) return dateStr;
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      return dateStr;
    }
  };

  const isLengkap = proposal.status?.toLowerCase() === 'lengkap';

  const handleDelete = () => {
    if (window.confirm(`Hapus proposal "${proposal.judulKegiatan}"?`)) {
      if (onDelete) onDelete(proposal.id);
    }
  };

  return (
    <article
      className={`proposal-card animate-fade-in ${isEditing ? 'is-editing' : ''}`}
      aria-label={`Proposal ${proposal.judulKegiatan}`}
    >
      <div className="card-header-row">
        <div className="card-tags-group">
          <span className="card-org-tag">
            <Building2 size={13} aria-hidden="true" />
            {proposal.namaOrganisasi || 'Himpunan Mahasiswa'}
          </span>
          {proposal.isPrioritas && (
            <span className="priority-tag">Prioritas</span>
          )}
        </div>
        <span className={`status-badge ${isLengkap ? 'lengkap' : 'draft'}`}>
          <span className="status-dot" aria-hidden="true"></span>
          {proposal.status || 'Draft'}
        </span>
      </div>

      <h4 className="card-title" title={proposal.judulKegiatan}>
        {proposal.judulKegiatan}
      </h4>

      <div className="card-meta-grid">
        <div className="card-meta-item">
          <Calendar size={14} aria-hidden="true" />
          <span>{formatDate(proposal.tanggalKegiatan)}</span>
        </div>
        <div className="card-meta-item">
          <User size={14} aria-hidden="true" />
          <span title={`PJ: ${proposal.penanggungJawab}`}>
            {proposal.penanggungJawab || 'Belum diisi'}
          </span>
        </div>
        <div className="card-meta-item">
          <MapPin size={14} aria-hidden="true" />
          <span title={proposal.lokasi}>{proposal.lokasi || 'Belum diisi'}</span>
        </div>
        <div className="card-meta-budget">
          <Coins size={14} aria-hidden="true" />
          <span>{formatRupiah(proposal.anggaran)}</span>
        </div>
      </div>

      <div className="card-footer-actions">
        <div className="card-footer-left">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onPreview && onPreview(proposal)}
            title="Pratinjau dokumen proposal siap cetak"
          >
            <Eye size={15} aria-hidden="true" />
            <span>Pratinjau</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onEdit && onEdit(proposal)}
            title="Ubah data proposal ini"
            aria-label={`Ubah proposal ${proposal.judulKegiatan}`}
          >
            <Pencil size={14} aria-hidden="true" />
            <span>Ubah</span>
          </button>
        </div>

        <button
          type="button"
          className="btn btn-danger-ghost btn-sm"
          onClick={handleDelete}
          disabled={isDeleting}
          title="Hapus proposal ini"
          aria-label={`Hapus proposal ${proposal.judulKegiatan}`}
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
