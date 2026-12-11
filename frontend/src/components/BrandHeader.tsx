'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch, roleToSlug } from '@/lib/api';
import { AuthUser } from '@/lib/types';

export function BrandLogo() {
  return (
    <Link className="brand ch-logo" href="/" aria-label="Mazezha home">
      <span className="brand__mark ch-logo__mark" aria-hidden="true">
        ✚
      </span>
      <span>
        Mazezha<span className="brand__dot">.</span>
      </span>
    </Link>
  );
}

export function PublicHeader({ active = '' }: { active?: string }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    apiFetch<{ user: AuthUser }>('/api/auth/me')
      .then(res => setUser(res.user))
      .catch(() => setUser(null));
  }, []);

  async function handleSignOut() {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    window.location.href = '/';
  }

  return (
    <header className="site-header ch-nav-wrap">
      <div className="site-container nav-bar ch-nav">
        <BrandLogo />
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-label="Open menu"
          onClick={() => setMenuOpen(prev => !prev)}
        >
          ☰
        </button>
        <nav
          className={`public-nav ch-nav__links ${menuOpen ? 'is-open' : ''}`}
          aria-label="Main navigation"
        >
          <Link href="/" aria-current={active === 'home' ? 'page' : undefined}>
            Home
          </Link>
          <Link href="/#how-it-works">How it works</Link>
          {user ? (
            <>
              <Link href={`/app/${roleToSlug(user.role)}`}>Dashboard</Link>
              <button className="nav-text-button" type="button" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/signin" aria-current={active === 'signin' ? 'page' : undefined}>
                Sign in
              </Link>
              <Link className="nav-cta ch-btn ch-btn--primary ch-btn--sm" href="/register">
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function CompactFooter() {
  return (
    <footer className="compact-footer">
      <div className="site-container">
        <span>© 2026 Mazezha Healthcare Network</span>
        <a href="mailto:zewdetsehay27@gmail.com">Contact support</a>
      </div>
    </footer>
  );
}
