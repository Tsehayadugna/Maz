'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CompactFooter, PublicHeader } from '@/components/BrandHeader';
import { apiFetch } from '@/lib/api';
import { AuthUser } from '@/lib/types';

export default function AdminLoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch<{ user: AuthUser }>('/api/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ login, password })
      });
      router.push('/app/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Administrator sign in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PublicHeader />
      <main className="auth-page">
        <div className="auth-wrap auth-wrap--form ch-card">
          <Link className="back-link" href="/signin">
            ← Standard sign in
          </Link>
          <span className="eyebrow ch-eyebrow">Restricted access</span>
          <h1>Administrator sign in</h1>
          <p className="auth-lead">
            For Mazezha platform administrators only. Accounts are provisioned securely via
            database seeding.
          </p>
          {error && (
            <div className="form-message" role="alert">
              {error}
            </div>
          )}
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-field form-field--full">
              <label htmlFor="admin-login">Administrator email or phone</label>
              <input
                id="admin-login"
                value={login}
                onChange={e => setLogin(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
            <div className="form-field form-field--full">
              <label htmlFor="admin-password">Password</label>
              <div className="password-wrap">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button
              className="button button--blue ch-btn ch-btn--primary button--wide"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Verifying...' : 'Sign in to Admin Console →'}
            </button>
          </form>
        </div>
      </main>
      <CompactFooter />
    </>
  );
}
