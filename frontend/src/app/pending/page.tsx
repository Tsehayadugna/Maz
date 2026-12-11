'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CompactFooter, PublicHeader } from '@/components/BrandHeader';
import { Icon } from '@/components/Icons';
import { apiFetch, roleToSlug } from '@/lib/api';
import { AuthUser } from '@/lib/types';

export default function PendingVerificationPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    apiFetch<{ user: AuthUser }>('/api/auth/me')
      .then(res => {
        setUser(res.user);
        if (res.user.accountStatus === 'ACTIVE') {
          router.replace(`/app/${roleToSlug(res.user.role)}`);
        }
      })
      .catch(() => {});
  }, [router]);

  async function handleSignOut() {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/signin');
  }

  return (
    <>
      <PublicHeader />
      <main className="auth-page">
        <section className="pending-card">
          <div className="pending-icon">
            <Icon name="clock" />
          </div>
          <span className="eyebrow ch-eyebrow">Registration received</span>
          <h1>Your account is being verified</h1>
          <p>
            Thanks for registering{user?.name ? `, ${user.name}` : ''}. An administrator (or
            affiliated hospital for doctors) will review your verification documents before
            enabling portal access.
          </p>
          <div className="pending-note">
            <strong>What happens next?</strong>
            <p>
              Once approved, you will receive a notification and can sign straight into your
              Mazezha dashboard.
            </p>
          </div>
          <div className="hero-actions">
            <Link className="button button--blue ch-btn ch-btn--primary" href="/signin">
              Return to sign in
            </Link>
            <button className="button button--quiet" type="button" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </section>
      </main>
      <CompactFooter />
    </>
  );
}
