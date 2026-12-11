'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CompactFooter, PublicHeader } from '@/components/BrandHeader';
import { Icon } from '@/components/Icons';
import { apiFetch } from '@/lib/api';

function VerifyEmailContent() {
  /* EMAIL_VERIFICATION_DISABLED: bypass verification & resend UI, direct users to sign in */
  return (
    <section className="pending-card">
      <div className="pending-icon">
        <Icon name="check" />
      </div>
      <span className="eyebrow ch-eyebrow">Account access</span>
      <h1>Email verification is not required</h1>
      <p>
        You can register and sign in to your Mazezha account directly without confirming your
        email address.
      </p>
      <div className="hero-actions" style={{ marginTop: 24 }}>
        <Link className="button button--blue ch-btn ch-btn--primary" href="/signin">
          Sign in to Mazezha →
        </Link>
        <Link className="button button--quiet" href="/register">
          Create an account
        </Link>
      </div>
    </section>
  );
}

/* EMAIL_VERIFICATION_DISABLED: original verification UI preserved for re-enabling later
function VerifyEmailContentOriginal() {
  const searchParams = useSearchParams();
  const status = searchParams.get('status') || 'sent';
  const reason = searchParams.get('reason') || '';
  const initialEmail = searchParams.get('email') || '';
  const accountStatus = searchParams.get('accountStatus') || '';

  const [email, setEmail] = useState(initialEmail);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');
  const [resending, setResending] = useState(false);

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    setResendMessage('');
    setResendError('');
    setResending(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setResendMessage(res.message);
    } catch (err) {
      setResendError(
        err instanceof Error ? err.message : 'Unable to resend confirmation email.'
      );
    } finally {
      setResending(false);
    }
  }

  if (status === 'success') {
    const isPendingApproval = accountStatus === 'PENDING';
    return (
      <section className="pending-card">
        <div className="pending-icon">
          <Icon name="check" />
        </div>
        <span className="eyebrow ch-eyebrow">Email verified</span>
        <h1>Your email address is confirmed</h1>
        <p>
          {isPendingApproval
            ? 'Your email has been verified. Because this is a healthcare provider account, an administrator (or affiliated hospital) will complete document review before your dashboard is activated.'
            : 'Your email has been verified and your Mazezha account is now active.'}
        </p>
        <div className="hero-actions" style={{ marginTop: 24 }}>
          <Link className="button button--blue ch-btn ch-btn--primary" href="/signin">
            Sign in to Mazezha →
          </Link>
        </div>
      </section>
    );
  }

  const errorReasons: Record<string, string> = {
    expired: 'This confirmation link has expired (links are valid for 24 hours).',
    used: 'This confirmation link has already been used.',
    invalid: 'This confirmation link is invalid or malformed.',
    missing: 'No confirmation token was provided.',
    mismatch: 'We could not match this confirmation link to an active email address.'
  };

  const isError = status === 'error';

  return (
    <section className="pending-card">
      <div className="pending-icon">
        <Icon name={isError ? 'bell' : 'clock'} />
      </div>
      <span className="eyebrow ch-eyebrow">
        {isError ? 'Confirmation link issue' : 'Check your inbox'}
      </span>
      <h1>
        {isError ? 'We could not verify your email' : 'Confirm your email address'}
      </h1>
      <p>
        {isError
          ? errorReasons[reason] || 'The confirmation link is invalid or has expired.'
          : `We sent a one-click confirmation email${initialEmail ? ` to ${initialEmail}` : ''}. Click the "Confirm Email Address" button in that email to activate your account.`}
      </p>

      <div className="pending-note">
        <strong>Did not receive the email?</strong>
        <p>
          Check your spam folder or request a new confirmation link below. Links expire after 24
          hours.
        </p>
      </div>

      {resendMessage && (
        <div className="form-message form-message--success" role="status">
          {resendMessage}
        </div>
      )}
      {resendError && (
        <div className="form-message" role="alert">
          {resendError}
        </div>
      )}

      <form onSubmit={handleResend} className="auth-form" style={{ marginTop: 18 }}>
        <div className="form-field form-field--full">
          <label htmlFor="resend-email">Registered email address</label>
          <input
            id="resend-email"
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <button
          className="button button--blue ch-btn ch-btn--primary button--wide"
          type="submit"
          disabled={resending}
        >
          {resending ? 'Sending link...' : 'Resend Confirmation Email'}
        </button>
      </form>

      <p className="auth-foot" style={{ marginTop: 20 }}>
        Already confirmed? <Link href="/signin">Sign in</Link>
      </p>
    </section>
  );
}
*/

export default function VerifyEmailPage() {
  return (
    <>
      <PublicHeader />
      <main className="auth-page">
        <Suspense
          fallback={
            <section className="pending-card">
              <h1>Loading verification status...</h1>
            </section>
          }
        >
          <VerifyEmailContent />
        </Suspense>
      </main>
      <CompactFooter />
    </>
  );
}
