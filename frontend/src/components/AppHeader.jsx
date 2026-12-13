import React from 'react';
import {
  FileText,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  PlusCircle,
  ShieldCheck,
  User,
} from 'lucide-react';

export default function AppHeader({
  appName = 'ProkerFlow',
  menuItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'tambah', label: 'Buat Proposal' },
    { id: 'daftar', label: 'Daftar Proposal' },
  ],
  activeMenu = 'dashboard',
  onSelectMenu,
  user = null,
  onLogout,
}) {
  const getIcon = (id) => {
    switch (id) {
      case 'dashboard':
        return <LayoutDashboard size={16} />;
      case 'tambah':
        return <PlusCircle size={16} />;
      case 'daftar':
        return <ListOrdered size={16} />;
      default:
        return <FileText size={16} />;
    }
  };

  return (
    <header className="header-wrapper">
      <div className="header-inner">
        <div className="header-brand">
          <div className="brand-logo-icon">
            <FileText size={22} />
          </div>
          <div className="brand-meta">
            <div className="brand-title">
              {appName}
              <span className="brand-badge">Telkom University</span>
            </div>
            <span className="brand-subtitle">
              Generator Proposal Program Kerja Himpunan Mahasiswa
            </span>
          </div>
        </div>

        {user ? (
          <div className="header-actions">
            <nav className="header-nav" aria-label="Navigasi Utama">
              {menuItems.map((item) => {
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item-btn ${isActive ? 'active' : ''}`}
                    onClick={() => onSelectMenu && onSelectMenu(item.id)}
                  >
                    {item.icon || getIcon(item.id)}
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="nav-count-badge">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="header-user-area">
              <span className="user-pill" title={`${user.name} (${user.email})`}>
                <User size={14} aria-hidden="true" />
                <span>{user.name}</span>
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onLogout}
                title="Keluar dan hapus token JWT dari browser"
              >
                <LogOut size={14} aria-hidden="true" />
                Keluar
              </button>
            </div>
          </div>
        ) : (
          <span className="security-pill">
            <ShieldCheck size={14} aria-hidden="true" />
            JWT Bearer Protected
          </span>
        )}
      </div>
    </header>
  );
}
