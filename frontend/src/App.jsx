import React, { useCallback, useEffect, useState } from 'react';
import AppHeader from './components/AppHeader';
import AuthPanel from './components/AuthPanel';
import SummaryCards from './components/SummaryCards';
import ProposalForm from './components/ProposalForm';
import ProposalList from './components/ProposalList';
import ProposalPreview from './components/ProposalPreview';
import {
  clearAuthSession,
  createProposal,
  deleteProposal,
  fetchCurrentUser,
  fetchProposals,
  getApiBaseUrl,
  getAuthToken,
  getStoredUser,
  setAuthSession,
  updateProposal,
} from './services/proposalsApi';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Pencil,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';

const CURRENT_YEAR = new Date().getFullYear();

export default function App() {
  const [authUser, setAuthUser] = useState(() =>
    getAuthToken() ? getStoredUser() : null
  );
  const [isCheckingAuth, setIsCheckingAuth] = useState(() =>
    Boolean(getAuthToken())
  );
  const [authNotice, setAuthNotice] = useState(null);

  const [proposals, setProposals] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);
  const [editingProposal, setEditingProposal] = useState(null);
  const [deletingProposalId, setDeletingProposalId] = useState(null);
  const [activePreviewProposal, setActivePreviewProposal] = useState(null);
  const [activeMenu, setActiveMenu] = useState('dashboard');

  const handleUnauthorized = useCallback(
    (message = 'Sesi login berakhir atau token JWT tidak valid. Silakan masuk kembali.') => {
      clearAuthSession();
      setAuthUser(null);
      setProposals([]);
      setEditingProposal(null);
      setActivePreviewProposal(null);
      setActionNotice(null);
      setAuthNotice(message);
    },
    []
  );

  const loadProposals = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const data = await fetchProposals();
      setProposals(Array.isArray(data) ? data : []);
    } catch (error) {
      if (error?.statusCode === 401) {
        handleUnauthorized();
        return;
      }
      setApiError(error?.message || 'Gagal mengambil data proposal dari server.');
    } finally {
      setIsLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      return;
    }

    let active = true;
    fetchCurrentUser()
      .then((user) => {
        if (!active) return;
        setAuthSession(token, user);
        setAuthUser(user);
        setAuthNotice(null);
      })
      .catch(() => {
        if (!active) return;
        handleUnauthorized();
      })
      .finally(() => {
        if (active) setIsCheckingAuth(false);
      });

    return () => {
      active = false;
    };
  }, [handleUnauthorized]);

  useEffect(() => {
    if (!authUser || isCheckingAuth) return;

    let active = true;
    fetchProposals()
      .then((data) => {
        if (!active) return;
        setProposals(Array.isArray(data) ? data : []);
        setApiError(null);
      })
      .catch((error) => {
        if (!active) return;
        if (error?.statusCode === 401) {
          handleUnauthorized();
          return;
        }
        setApiError(error?.message || 'Gagal mengambil data proposal dari server.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authUser, isCheckingAuth, handleUnauthorized]);

  const handleAuthenticated = (authResponse) => {
    setAuthSession(authResponse.accessToken, authResponse.user);
    setAuthUser(authResponse.user);
    setAuthNotice(null);
    setActionNotice({
      type: 'success',
      message: `Selamat datang, ${authResponse.user.name}. Token JWT Bearer aktif untuk sesi ini.`,
    });
  };

  const handleLogout = () => {
    clearAuthSession();
    setAuthUser(null);
    setProposals([]);
    setEditingProposal(null);
    setActivePreviewProposal(null);
    setActionNotice(null);
    setAuthNotice(null);
  };

  const showNotice = (type, message) => {
    setActionNotice({ type, message });
  };

  const handleSubmitProposal = async (payload, proposalId) => {
    try {
      if (proposalId !== null) {
        const updated = await updateProposal(proposalId, payload);
        setProposals((prev) =>
          prev.map((item) => (item.id === proposalId ? updated : item))
        );
        if (activePreviewProposal?.id === proposalId) {
          setActivePreviewProposal(updated);
        }
        setEditingProposal(null);
        showNotice('success', `Proposal "${updated.judulKegiatan}" berhasil diperbarui.`);
        return updated;
      }

      const created = await createProposal(payload);
      setProposals((prev) => [created, ...prev]);
      showNotice('success', `Proposal "${created.judulKegiatan}" berhasil ditambahkan.`);
      return created;
    } catch (error) {
      if (error?.statusCode === 401) {
        handleUnauthorized();
      }
      throw error;
    }
  };

  const handleStartEdit = (proposal) => {
    setEditingProposal(proposal);
    setActiveMenu('tambah');
    const formSection = document.getElementById('form-section');
    if (formSection) {
      formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const judulInput = document.getElementById('judulKegiatan');
    if (judulInput) judulInput.focus();
  };

  const handleCancelEdit = () => {
    setEditingProposal(null);
  };

  const handleDeleteProposal = async (proposalId) => {
    setDeletingProposalId(proposalId);
    try {
      const result = await deleteProposal(proposalId);
      setProposals((prev) => prev.filter((p) => p.id !== proposalId));
      if (editingProposal?.id === proposalId) {
        setEditingProposal(null);
      }
      if (activePreviewProposal?.id === proposalId) {
        setActivePreviewProposal(null);
      }
      showNotice('success', result?.message || 'Proposal berhasil dihapus dari server.');
    } catch (error) {
      if (error?.statusCode === 401) {
        handleUnauthorized();
        return;
      }
      showNotice('error', error?.message || 'Gagal menghapus proposal.');
    } finally {
      setDeletingProposalId(null);
    }
  };

  const handlePreviewProposal = (proposal) => {
    setActivePreviewProposal(proposal);
  };

  const handleClosePreview = () => {
    setActivePreviewProposal(null);
  };

  const handleSelectMenu = (menuId) => {
    setActiveMenu(menuId);
    if (menuId === 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (menuId === 'tambah') {
      const formSection = document.getElementById('form-section');
      if (formSection) formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const judulInput = document.getElementById('judulKegiatan');
      if (judulInput) judulInput.focus();
      return;
    }
    if (menuId === 'daftar') {
      const listSection = document.getElementById('list-section');
      if (listSection) listSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const totalProposals = proposals.length;
  const draftCount = proposals.filter((p) => p.status?.toLowerCase() === 'draft').length;
  const completeCount = proposals.filter((p) => p.status?.toLowerCase() === 'lengkap').length;
  const totalBudget = proposals.reduce((acc, curr) => acc + (Number(curr.anggaran) || 0), 0);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'tambah', label: editingProposal ? 'Ubah Proposal' : 'Buat Proposal' },
    { id: 'daftar', label: 'Daftar Proposal', badge: totalProposals },
  ];

  return (
    <div className="app-container">
      <AppHeader
        appName="ProkerFlow"
        menuItems={menuItems}
        activeMenu={activeMenu}
        onSelectMenu={handleSelectMenu}
        user={authUser}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {isCheckingAuth ? (
          <div className="state-box" role="status">
            <RefreshCw size={20} className="spin-icon" aria-hidden="true" />
            <div className="state-box-title">Memverifikasi sesi JWT...</div>
          </div>
        ) : !authUser ? (
          <AuthPanel
            onAuthenticated={handleAuthenticated}
            initialNotice={authNotice}
          />
        ) : (
          <>
            <section className="hero-section">
              <p className="hero-tag">Telkom University | Generator Proposal Program Kerja</p>
              <h1 className="hero-title">
                Proposal Program Kerja <span>Himpunan Mahasiswa</span>
              </h1>
              <p className="hero-desc">
                Standarisasi format dokumen proposal organisasi mahasiswa. Tambah, ubah, hapus, dan cetak dokumen resmi yang tersinkronisasi langsung dengan backend NestJS + PostgreSQL (JWT Protected).
              </p>
            </section>

            {actionNotice && (
              <div
                className={`global-notice ${actionNotice.type}`}
                role={actionNotice.type === 'error' ? 'alert' : 'status'}
              >
                <div className="global-notice-body">
                  {actionNotice.type === 'success' ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <AlertCircle size={16} aria-hidden="true" />
                  )}
                  <span>{actionNotice.message}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActionNotice(null)}
                >
                  Tutup
                </button>
              </div>
            )}

            <SummaryCards
              total={totalProposals}
              draftCount={draftCount}
              completeCount={completeCount}
              totalBudget={totalBudget}
            />

            <div className="content-grid with-sidebar">
              <section
                id="form-section"
                className="section-box"
                aria-labelledby="form-section-title"
              >
                <div className="section-header">
                  <div className="section-header-left">
                    <div className="section-header-icon">
                      {editingProposal ? (
                        <Pencil size={18} aria-hidden="true" />
                      ) : (
                        <PlusCircle size={18} aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <h2 id="form-section-title" className="section-title">
                        {editingProposal ? 'Ubah Proposal' : 'Buat Proposal Baru'}
                      </h2>
                      <span className="section-subtitle">
                        {editingProposal
                          ? `Perbarui data proposal ID #${editingProposal.id} melalui PATCH /proposals/${editingProposal.id}`
                          : 'Kirim data kegiatan baru melalui POST /proposals (Bearer JWT)'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="section-body">
                  <ProposalForm
                    key={editingProposal ? `edit-${editingProposal.id}` : 'create'}
                    onSubmitProposal={handleSubmitProposal}
                    editingProposal={editingProposal}
                    onCancelEdit={handleCancelEdit}
                    onUnauthorized={handleUnauthorized}
                  />
                </div>
              </section>

              <section
                id="list-section"
                className="section-box"
                aria-labelledby="list-section-title"
              >
                <div className="section-header">
                  <div className="section-header-left">
                    <div className="section-header-icon">
                      <FileText size={18} aria-hidden="true" />
                    </div>
                    <div>
                      <h2 id="list-section-title" className="section-title">
                        Daftar Proposal Program Kerja
                      </h2>
                      <span className="section-subtitle">
                        Menampilkan {totalProposals} proposal dari API ({getApiBaseUrl()}/proposals)
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={loadProposals}
                    disabled={isLoading}
                    title="Sinkronkan ulang daftar proposal dari backend"
                  >
                    <RefreshCw
                      size={14}
                      className={isLoading ? 'spin-icon' : ''}
                      aria-hidden="true"
                    />
                    Segarkan
                  </button>
                </div>

                <div className="section-body">
                  <ProposalList
                    proposals={proposals}
                    isLoading={isLoading}
                    error={apiError}
                    onRetry={loadProposals}
                    onPreview={handlePreviewProposal}
                    onEdit={handleStartEdit}
                    onDelete={handleDeleteProposal}
                    editingProposalId={editingProposal?.id ?? null}
                    deletingProposalId={deletingProposalId}
                    onNewProposalClick={() => handleSelectMenu('tambah')}
                  />
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      {activePreviewProposal && (
        <ProposalPreview
          proposal={activePreviewProposal}
          onClose={handleClosePreview}
        />
      )}

      <footer className="app-footer">
        <div className="app-footer-content">
          <div>
            <strong>ProkerFlow</strong> &copy; {CURRENT_YEAR} | Telkom University Student Organization Proposal Generator
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>
            React Frontend + NestJS MVC REST API + PostgreSQL + JWT Auth
          </div>
        </div>
      </footer>
    </div>
  );
}
