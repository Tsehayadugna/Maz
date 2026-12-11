'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CompactFooter, PublicHeader } from '@/components/BrandHeader';
import { ApiError, apiFetch, roleToSlug } from '@/lib/api';
import { AuthUser } from '@/lib/types';

const DEMO_ACCOUNTS = [
  { label: 'Hospital', email: 'hospital@mazezha.demo' },
  { label: 'Pharmacy (Blue Nile)', email: 'pharmacy@mazezha.demo' },
  { label: 'Pharmacy (Lideta)', email: 'pharmacy2@mazezha.demo' },
  { label: 'Doctor', email: 'doctor@mazezha.demo' },
  { label: 'Patient (Selamawit)', email: 'patient@mazezha.demo' },
  { label: 'Patient (Dawit)', email: 'patient2@mazezha.demo' }
];

export default function SignInPage() {
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  /* EMAIL_VERIFICATION_DISABLED: resend UI state commented out
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resendStatus, setResendStatus] = useState('');
  */
  const [loading, setLoading] = useState(false);

  async function signInWithCredentials(loginValue: string, passwordValue: string) {
    setError('');
    // setUnverifiedEmail('');
    // setResendStatus('');
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ login: loginValue, password: passwordValue })
      });
      if (res.user.accountStatus === 'PENDING') {
        router.push('/pending');
      } else {
        router.push(`/app/${roleToSlug(res.user.role)}`);
      }
    } catch (err) {
      /* EMAIL_VERIFICATION_DISABLED:
      if (err instanceof ApiError && err.code === 'EMAIL_NOT_VERIFIED' && err.email) {
        setUnverifiedEmail(err.email);
      }
      */
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  }

  /* EMAIL_VERIFICATION_DISABLED:
  async function handleResendVerification() {
    if (!unverifiedEmail) return;
    setResendStatus('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: unverifiedEmail })
      });
      setResendStatus(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend confirmation email.');
    }
  }
  */

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    await signInWithCredentials(login, password);
  }

  return (
    <>
      <PublicHeader active="signin" />
      <main className="auth-page">
        <div className="auth-wrap auth-wrap--form ch-card">
          <Link className="back-link" href="/">
            ← Back to home
          </Link>
          <span className="eyebrow ch-eyebrow">Welcome to Mazezha</span>
          <h1>Sign in to your account</h1>
          <p className="auth-lead">
            Use your registered email address or phone number to continue.
          </p>
          {error && (
            <div className="form-message" role="alert">
              {error}
              {/* EMAIL_VERIFICATION_DISABLED: resend button hidden
              {unverifiedEmail && (
                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="inline-link"
                    onClick={handleResendVerification}
                  >
                    Resend Confirmation Email →
                  </button>
                </div>
              )}
              */}
            </div>
          )}
          {/* EMAIL_VERIFICATION_DISABLED: resendStatus && (...) */}
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-field form-field--full">
              <label htmlFor="login">Email or phone number</label>
              <input
                id="login"
                name="login"
                value={login}
                onChange={e => setLogin(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
            <div className="form-field form-field--full">
              <label htmlFor="password">Password</label>
              <div className="password-wrap">
                <input
                  id="password"
                  name="password"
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
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>
          </form>
          <p className="auth-foot">
            New to Mazezha? <Link href="/register">Create an account</Link>
          </p>
          <section className="demo-access" aria-labelledby="demo-access-title">
            <h2 id="demo-access-title">Explore with a demo account</h2>
            <p>
              Open a sample dashboard. The shared demo password is <strong>Demo1234!</strong>
            </p>
            <div className="demo-account-grid">
              {DEMO_ACCOUNTS.map(account => (
                <button
                  key={account.email}
                  className="demo-account"
                  type="button"
                  disabled={loading}
                  onClick={() => signInWithCredentials(account.email, 'Demo1234!')}
                >
                  <strong>{account.label}</strong>
                  <span>{account.email}</span>
                  <b>Open dashboard →</b>
                </button>
              ))}
            </div>
          </section>
          <p className="admin-note">
            Public administrator registration is disabled. Administrators sign in via the{' '}
            <Link href="/admin/login">Administrator Portal</Link>.
          </p>
        </div>
      </main>
      <CompactFooter />
    </>
  );
}
