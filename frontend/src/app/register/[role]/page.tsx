'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { CompactFooter, PublicHeader } from '@/components/BrandHeader';
import { apiFetch, roleToSlug } from '@/lib/api';
import { AuthUser } from '@/lib/types';

const ALLOWED_ROLES = new Set(['hospital', 'pharmacy', 'doctor', 'patient']);

export default function RoleRegistrationPage() {
  const params = useParams<{ role: string }>();
  const router = useRouter();
  const rawRole = String(params?.role || '').toLowerCase();
  const isValid = ALLOWED_ROLES.has(rawRole);
  const roleName = rawRole.charAt(0).toUpperCase() + rawRole.slice(1);
  const isPatient = rawRole === 'patient';
  const isDoctor = rawRole === 'doctor';

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isValid) {
    return (
      <>
        <PublicHeader />
        <main className="auth-page">
          <div className="auth-wrap auth-wrap--form ch-card">
            <h1>Registration not available</h1>
            <p className="auth-lead">
              Public registration is only available for Hospital, Pharmacy, Doctor, and Patient
              accounts.
            </p>
            <Link className="button button--blue ch-btn ch-btn--primary" href="/register">
              Choose an account type
            </Link>
          </div>
        </main>
        <CompactFooter />
      </>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get('password') || '');
    const confirm = String(formData.get('confirmPassword') || '');

    if (password !== confirm) {
      setError('Your passwords do not match.');
      return;
    }

    formData.delete('confirmPassword');
    setSubmitting(true);

    try {
      const res = await apiFetch<{
        user: AuthUser;
        requiresEmailVerification?: boolean;
      }>(`/api/auth/register/${rawRole}`, {
        method: 'POST',
        body: formData
      });
      /* EMAIL_VERIFICATION_DISABLED: bypass verification redirect
      if (res.requiresEmailVerification) {
        const emailParam = encodeURIComponent(res.user.email || '');
        router.push(`/verify-email?status=sent&email=${emailParam}`);
      } else */ if (res.user.accountStatus === 'PENDING') {
        router.push('/pending');
      } else {
        router.push(`/app/${roleToSlug(res.user.role)}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PublicHeader />
      <main className="auth-page">
        <div className="auth-wrap auth-wrap--form ch-card">
          <Link className="back-link" href="/register">
            ← Choose another account type
          </Link>
          <span className="eyebrow ch-eyebrow">{roleName} portal</span>
          <h1>Register your {rawRole}</h1>
          <p className="auth-lead">
            {isPatient
              ? 'Create an account to view prescriptions, search pharmacies, and follow request updates.'
              : 'Submit your details and verification document before joining the Mazezha network.'}
          </p>
          {error && (
            <div className="form-message" role="alert">
              {error}
            </div>
          )}
          <form className="auth-form" onSubmit={handleSubmit}>
            {isPatient ? (
              <>
                <div className="form-field">
                  <label htmlFor="name">Full name</label>
                  <input id="name" name="name" required autoComplete="name" />
                </div>
                <div className="form-field">
                  <label htmlFor="phone">Phone number</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="+251 911 000 000"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="email">Email address (optional)</label>
                  <input id="email" name="email" type="email" autoComplete="email" />
                </div>
                <div className="form-field">
                  <label htmlFor="city">City / location</label>
                  <input id="city" name="city" placeholder="Addis Ababa" />
                </div>
              </>
            ) : (
              <>
                <div className="form-field">
                  <label htmlFor="organization">
                    {isDoctor ? 'Full name (Dr. ...)' : `${roleName} name`}
                  </label>
                  <input
                    id="organization"
                    name={isDoctor ? 'name' : 'organization'}
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="license">
                    {rawRole === 'hospital'
                      ? 'Hospital license number'
                      : rawRole === 'doctor'
                        ? 'Medical license number'
                        : 'Pharmacy license number'}
                  </label>
                  <input id="license" name="license" required />
                </div>
                <div className="form-field">
                  <label htmlFor="email">Email address</label>
                  <input id="email" name="email" type="email" required autoComplete="email" />
                </div>
                <div className="form-field">
                  <label htmlFor="phone">Phone number</label>
                  <input id="phone" name="phone" type="tel" required autoComplete="tel" />
                </div>
                <div className="form-field form-field--full">
                  <label htmlFor="address">Address and location</label>
                  <input
                    id="address"
                    name="address"
                    required
                    placeholder="Street, subcity, city"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="contactName">
                    {isDoctor
                      ? 'Specialty'
                      : rawRole === 'hospital'
                        ? 'Administrator name'
                        : 'Pharmacist or owner name'}
                  </label>
                  <input
                    id="contactName"
                    name={isDoctor ? 'specialty' : 'contactName'}
                    required
                    placeholder={isDoctor ? 'General Practice' : undefined}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="document">Verification document</label>
                  <input
                    id="document"
                    name="document"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    required
                  />
                  <small>PDF, JPG or PNG (max 10 MB). Stored securely for verification.</small>
                </div>
              </>
            )}

            <div className="form-field">
              <label htmlFor="password">Password</label>
              <div className="password-wrap">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <small>Use at least 8 characters.</small>
            </div>

            <div className="form-field">
              <label htmlFor="confirmPassword">Confirm password</label>
              <div className="password-wrap">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
            </div>

            <button
              className="button button--blue ch-btn ch-btn--primary button--wide"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : `Create ${rawRole} account →`}
            </button>
          </form>
          <p className="auth-foot">
            Already registered? <Link href="/signin">Sign in</Link>
          </p>
        </div>
      </main>
      <CompactFooter />
    </>
  );
}
