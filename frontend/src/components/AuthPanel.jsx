import React, { useState } from 'react';
import { AlertCircle, Lock, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { loginUser, registerUser } from '../services/proposalsApi';

export default function AuthPanel({ onAuthenticated, initialNotice = null }) {
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    organization: 'HMSE Telkom University',
  });
  const [errorMessage, setErrorMessage] = useState(initialNotice);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage(null);

    if (isRegister && formData.name.trim().length < 3) {
      setErrorMessage('Nama lengkap wajib diisi minimal 3 karakter.');
      return;
    }
    if (!formData.email.trim()) {
      setErrorMessage('Email wajib diisi.');
      return;
    }
    if (formData.password.length < (isRegister ? 8 : 1)) {
      setErrorMessage(
        isRegister ? 'Password minimal 8 karakter.' : 'Password wajib diisi.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = isRegister
        ? await registerUser({
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
            organization: formData.organization.trim() || undefined,
          })
        : await loginUser({
            email: formData.email.trim(),
            password: formData.password,
          });

      onAuthenticated(response);
    } catch (error) {
      setErrorMessage(error?.message || 'Autentikasi gagal. Periksa data Anda.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <section className="section-box auth-card" aria-labelledby="auth-panel-title">
        <div className="section-header">
          <div className="section-header-left">
            <div className="section-header-icon">
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
            <div>
              <h1 id="auth-panel-title" className="section-title">
                {isRegister ? 'Daftar Akun ProkerFlow' : 'Masuk ke ProkerFlow'}
              </h1>
              <span className="section-subtitle">
                Dilindungi JWT Bearer Auth, bcrypt hashing, Helmet, dan Rate Limiting
              </span>
            </div>
          </div>
        </div>

        <div className="section-body">
          <div className="auth-tabs" role="tablist" aria-label="Mode Autentikasi">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`auth-tab-btn ${!isRegister ? 'active' : ''}`}
              onClick={() => handleSwitchMode('login')}
              disabled={isSubmitting}
            >
              <LogIn size={15} aria-hidden="true" />
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`auth-tab-btn ${isRegister ? 'active' : ''}`}
              onClick={() => handleSwitchMode('register')}
              disabled={isSubmitting}
            >
              <UserPlus size={15} aria-hidden="true" />
              Daftar Akun
            </button>
          </div>

          {errorMessage && (
            <div className="form-feedback-alert error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            {isRegister && (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-name">
                    <span>
                      Nama Lengkap<span className="form-required">*</span>
                    </span>
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    className="form-input"
                    placeholder="Contoh: Nadia Aulia Rahman"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="auth-organization">
                    <span>Himpunan / Organisasi</span>
                  </label>
                  <input
                    id="auth-organization"
                    name="organization"
                    type="text"
                    className="form-input"
                    placeholder="Contoh: HMSE Telkom University"
                    value={formData.organization}
                    onChange={handleChange}
                    disabled={isSubmitting}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">
                <span>
                  Email<span className="form-required">*</span>
                </span>
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                className="form-input"
                placeholder="nama@prokerflow.telkom.ac.id"
                value={formData.email}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">
                <span>
                  Password<span className="form-required">*</span>
                </span>
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                className="form-input"
                placeholder={isRegister ? 'Minimal 8 karakter' : 'Masukkan password Anda'}
                value={formData.password}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={isSubmitting}
            >
              <Lock size={15} aria-hidden="true" />
              {isSubmitting
                ? 'Memproses...'
                : isRegister
                  ? 'Daftar & Masuk'
                  : 'Masuk dengan JWT'}
            </button>
          </form>

          {!isRegister &&
            (import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_HINT === 'true') && (
              <div className="auth-demo-hint">
                <strong>Akun demo lokal:</strong>{' '}
                <code>admin@prokerflow.telkom.ac.id</code> · password default seed{' '}
                <code>ProkerFlow2026!</code>
              </div>
            )}
        </div>
      </section>
    </div>
  );
}
