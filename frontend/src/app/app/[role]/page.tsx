'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/BrandHeader';
import { Icon } from '@/components/Icons';
import { AdminDashboard } from '@/components/dashboards/AdminDashboard';
import { DoctorDashboard } from '@/components/dashboards/DoctorDashboard';
import { HospitalDashboard } from '@/components/dashboards/HospitalDashboard';
import { PatientDashboard } from '@/components/dashboards/PatientDashboard';
import { PharmacyDashboard } from '@/components/dashboards/PharmacyDashboard';
import { apiFetch, roleLabel, roleToSlug } from '@/lib/api';
import { AuthUser } from '@/lib/types';

const portalNav: Record<string, Array<[string, string, string]>> = {
  hospital: [
    ['overview', 'Overview', 'hospital'],
    ['doctors', 'Doctors', 'patient'],
    ['patients', 'Patients', 'people'],
    ['prescriptions', 'Prescriptions', 'prescription'],
    ['pharmacies', 'Connected pharmacies', 'pharmacy'],
    ['profile', 'Hospital profile', 'hospital'],
    ['notifications', 'Notifications', 'bell'],
    ['settings', 'Notification settings', 'settings']
  ],
  doctor: [
    ['overview', 'Overview', 'patient'],
    ['prescriptions', 'Prescriptions', 'prescription'],
    ['patients', 'Patients', 'people'],
    ['pharmacies', 'Connected pharmacies', 'pharmacy'],
    ['notifications', 'Notifications', 'bell'],
    ['settings', 'Notification settings', 'settings']
  ],
  pharmacy: [
    ['overview', 'Overview', 'pharmacy'],
    ['inventory', 'Medicine inventory', 'box'],
    ['requests', 'Prescription requests', 'prescription'],
    ['profile', 'Pharmacy profile', 'hospital'],
    ['notifications', 'Notifications', 'bell'],
    ['settings', 'Notification settings', 'settings']
  ],
  patient: [
    ['overview', 'Overview', 'patient'],
    ['prescriptions', 'My prescriptions', 'prescription'],
    ['medicines', 'Search medicines', 'search'],
    ['pharmacies', 'Nearby pharmacies', 'pharmacy'],
    ['requests', 'My requests', 'clock'],
    ['notifications', 'Notifications', 'bell'],
    ['settings', 'Preferences', 'settings']
  ],
  admin: [
    ['overview', 'Overview', 'hospital'],
    ['registrations', 'Verification queue', 'check'],
    ['hospitals', 'Hospitals', 'hospital'],
    ['pharmacies', 'Pharmacies', 'pharmacy'],
    ['users', 'Users and roles', 'people'],
    ['analytics', 'Prescriptions monitor', 'chart'],
    ['notifications', 'Notifications', 'bell'],
    ['settings', 'Platform settings', 'settings']
  ]
};

export default function RoleDashboardPage() {
  const params = useParams<{ role: string }>();
  const router = useRouter();
  const routeRole = String(params?.role || '').toLowerCase();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(null);

  function showToast(message: string, kind: 'success' | 'error' = 'success') {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 3500);
  }

  useEffect(() => {
    apiFetch<{ user: AuthUser }>('/api/auth/me')
      .then(res => {
        const me = res.user;
        if (me.accountStatus === 'PENDING') {
          router.replace('/pending');
          return;
        }
        const expectedSlug = roleToSlug(me.role);
        if (expectedSlug !== routeRole) {
          router.replace(`/app/${expectedSlug}`);
          return;
        }
        setUser(me);
        setLoading(false);
      })
      .catch(() => {
        router.replace(routeRole === 'admin' ? '/admin/login' : '/signin');
      });
  }, [routeRole, router]);

  async function handleSignOut() {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/');
  }

  if (loading || !user) {
    return (
      <main className="auth-page">
        <div className="pending-card">
          <h1>Loading portal...</h1>
          <p>Verifying your Mazezha session.</p>
        </div>
      </main>
    );
  }

  const navItems = portalNav[routeRole] || [];
  const initials = (user.name || 'M')
    .split(/\s+/)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      <header className="dash-header">
        <div className="site-container dash-header__inner">
          <BrandLogo />
          <div className="dash-user">
            <span className="user-avatar">{initials}</span>
            <span className="dash-user__copy">
              <strong>{user.name}</strong>
              <small>{roleLabel(user.role)}</small>
            </span>
            <button
              className="button button--quiet button--small ch-btn ch-btn--ghost ch-btn--sm"
              type="button"
              onClick={handleSignOut}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-shell">
        <aside className={`dashboard-sidebar ${mobileNavOpen ? 'is-open' : ''}`}>
          <div className="sidebar-heading">YOUR WORKSPACE</div>
          <nav aria-label="Portal navigation">
            {navItems.map(([key, label, glyph]) => (
              <button
                key={key}
                type="button"
                className="dash-nav-link"
                style={{ border: 0, background: activePage === key ? '#fff' : 'transparent', textAlign: 'left', cursor: 'pointer' }}
                aria-current={activePage === key ? 'page' : undefined}
                onClick={() => {
                  setActivePage(key);
                  setMobileNavOpen(false);
                }}
              >
                <Icon name={glyph} />
                <span>{label}</span>
              </button>
            ))}
            <Link className="dash-nav-link" href="/">
              <Icon name="hospital" />
              <span>Home</span>
            </Link>
          </nav>
          <div className="sidebar-support">
            <strong>Need help?</strong>
            <p>Contact the Mazezha support team.</p>
            <a href="mailto:zewdetsehay27@gmail.com">Contact support</a>
          </div>
        </aside>

        <main className="dashboard-main">
          <div className="dashboard-page-heading">
            <div>
              <span className="eyebrow">{roleLabel(user.role)}</span>
              <h1>
                {navItems.find(item => item[0] === activePage)?.[1] || 'Dashboard'}
              </h1>
            </div>
            <button
              className="mobile-nav-toggle"
              type="button"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(p => !p)}
            >
              ☰ Menu
            </button>
          </div>

          {routeRole === 'hospital' && (
            <HospitalDashboard
              user={user}
              page={activePage}
              onNavigatePage={setActivePage}
              onToast={showToast}
            />
          )}
          {routeRole === 'doctor' && (
            <DoctorDashboard
              user={user}
              page={activePage}
              onNavigatePage={setActivePage}
              onToast={showToast}
            />
          )}
          {routeRole === 'pharmacy' && (
            <PharmacyDashboard
              user={user}
              page={activePage}
              onNavigatePage={setActivePage}
              onToast={showToast}
            />
          )}
          {routeRole === 'patient' && (
            <PatientDashboard
              user={user}
              page={activePage}
              onNavigatePage={setActivePage}
              onToast={showToast}
            />
          )}
          {routeRole === 'admin' && (
            <AdminDashboard
              user={user}
              page={activePage}
              onNavigatePage={setActivePage}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {toast && (
        <div className={`toast toast--${toast.kind}`} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </>
  );
}
