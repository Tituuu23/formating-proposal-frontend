import React, { useState } from 'react';
import ProposalCard from './ProposalCard';
import EmptyState from './EmptyState';
import { Search, Filter, AlertTriangle, RefreshCw, Loader2 } from 'lucide-react';

export default function ProposalList({
  proposals = [],
  isLoading = false,
  error = null,
  onRetry,
  onPreview,
  onEdit,
  onDelete,
  editingProposalId = null,
  deletingProposalId = null,
  onNewProposalClick,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  if (isLoading) {
    return (
      <div className="state-box" role="status" aria-live="polite">
        <Loader2 size={24} className="spin-icon" aria-hidden="true" />
        <p className="state-box-title">Memuat data proposal dari server NestJS...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-box is-error" role="alert">
        <AlertTriangle size={24} aria-hidden="true" />
        <p className="state-box-title">Gagal memuat daftar proposal</p>
        <p className="state-box-desc">{error}</p>
        {onRetry && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
            <RefreshCw size={14} aria-hidden="true" />
            Muat Ulang
          </button>
        )}
      </div>
    );
  }

  if (!proposals || proposals.length === 0) {
    return (
      <EmptyState
        entityName="proposal"
        onActionClick={onNewProposalClick}
      />
    );
  }

  const filteredProposals = proposals.filter((p) => {
    const matchesSearch =
      p.judulKegiatan?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.namaOrganisasi?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.penanggungJawab?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      p.status?.toUpperCase() === statusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="proposal-list-wrapper">
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
        <div style={{ position: 'relative', flex: '1', minWidth: '220px' }}>
          <Search
            size={16}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '0.75rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: '2.25rem' }}
            placeholder="Cari judul proker, himpunan, atau PJ..."
            aria-label="Cari proposal"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={15} color="var(--text-secondary)" aria-hidden="true" />
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '130px' }}
            aria-label="Filter status proposal"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Semua Status</option>
            <option value="LENGKAP">Lengkap</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      {filteredProposals.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Tidak ada proposal yang sesuai dengan pencarian &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="proposal-cards-grid">
          {filteredProposals.map((proposal) => (
            <ProposalCard
              key={proposal.id}
              proposal={proposal}
              onPreview={onPreview}
              onEdit={onEdit}
              onDelete={onDelete}
              isEditing={editingProposalId === proposal.id}
              isDeleting={deletingProposalId === proposal.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
