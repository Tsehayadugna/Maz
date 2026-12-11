'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { AuthUser, Prescription } from '@/lib/types';
import { Icon } from '@/components/Icons';
import { NotificationSettingsPanel } from '@/components/NotificationSettingsPanel';

interface AdminStats {
  hospitalsCount: number;
  pharmaciesCount: number;
  doctorsCount: number;
  patientsCount: number;
  prescriptionsCount: number;
  pendingVerifications: number;
}

interface PendingDoc {
  id: string;
  originalName: string;
}

interface PendingReg {
  id: string;
  name?: string;
  licenseNumber: string;
  city?: string;
  specialty?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    uploadedDocuments: PendingDoc[];
  };
}

interface AdminUserRow {
  id: string;
  role: string;
  name: string;
  email: string | null;
  phone: string;
  accountStatus: string;
}

export function AdminDashboard({
  user,
  page,
  onNavigatePage,
  onToast
}: {
  user: AuthUser;
  page: string;
  onNavigatePage: (page: string) => void;
  onToast: (msg: string, kind?: 'success' | 'error') => void;
}) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pendingHospitals, setPendingHospitals] = useState<PendingReg[]>([]);
  const [pendingPharmacies, setPendingPharmacies] = useState<PendingReg[]>([]);
  const [pendingDoctors, setPendingDoctors] = useState<PendingReg[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [pharmacies, setPharmacies] = useState<any[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  async function loadAll() {
    try {
      const [sRes, rRes, hRes, phRes, uRes, rxRes] = await Promise.all([
        apiFetch<{ stats: AdminStats }>('/api/admin/stats'),
        apiFetch<{
          hospitals: PendingReg[];
          pharmacies: PendingReg[];
          doctors: PendingReg[];
        }>('/api/admin/registrations'),
        apiFetch<{ hospitals: any[] }>('/api/admin/hospitals'),
        apiFetch<{ pharmacies: any[] }>('/api/admin/pharmacies'),
        apiFetch<{ users: AdminUserRow[] }>('/api/admin/users'),
        apiFetch<{ prescriptions: Prescription[] }>('/api/admin/prescriptions')
      ]);
      setStats(sRes.stats);
      setPendingHospitals(rRes.hospitals);
      setPendingPharmacies(rRes.pharmacies);
      setPendingDoctors(rRes.doctors);
      setHospitals(hRes.hospitals);
      setPharmacies(phRes.pharmacies);
      setUsers(uRes.users);
      setPrescriptions(rxRes.prescriptions);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function verifyAccount(
    role: 'hospital' | 'pharmacy' | 'doctor',
    profileId: string,
    decision: 'VERIFIED' | 'REJECTED'
  ) {
    try {
      await apiFetch(`/api/admin/verify/${role}/${profileId}`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, authorizeDoctor: true })
      });
      onToast(`${role} account ${decision.toLowerCase()}.`);
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verification failed.', 'error');
    }
  }

  async function updateUserStatus(userId: string, accountStatus: string) {
    try {
      await apiFetch(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ accountStatus })
      });
      onToast(`User status updated to ${accountStatus}.`);
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  }

  if (page === 'notifications' || page === 'settings') {
    return <NotificationSettingsPanel user={user} onToast={onToast} mode={page} />;
  }

  if (page === 'registrations') {
    const queue = [
      ...pendingHospitals.map(h => ({ ...h, role: 'hospital' as const })),
      ...pendingPharmacies.map(p => ({ ...p, role: 'pharmacy' as const })),
      ...pendingDoctors.map(d => ({ ...d, role: 'doctor' as const }))
    ];
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Verification queue</h2>
            <p>{queue.length} accounts awaiting review</p>
          </div>
        </div>
        {queue.length === 0 ? (
          <div className="empty-state">
            <strong>All caught up</strong>
            <span>There are no pending hospital, pharmacy, or doctor verifications.</span>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Name &amp; License</th>
                  <th>Document</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {queue.map(item => (
                  <tr key={`${item.role}-${item.id}`}>
                    <td>
                      <span className="status-pill">{item.role.toUpperCase()}</span>
                    </td>
                    <td>
                      <strong>{item.name || item.user.name}</strong>
                      <div style={{ color: 'var(--ch-slate)' }}>
                        License: {item.licenseNumber} · {item.user.email}
                      </div>
                    </td>
                    <td>
                      {item.user.uploadedDocuments[0] ? (
                        <a
                          href={`/api/files/${item.user.uploadedDocuments[0].id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-link"
                        >
                          {item.user.uploadedDocuments[0].originalName}
                        </a>
                      ) : (
                        'No file'
                      )}
                    </td>
                    <td style={{ display: 'flex', gap: 12 }}>
                      <button
                        type="button"
                        className="inline-link"
                        onClick={() => verifyAccount(item.role, item.id, 'VERIFIED')}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="inline-link"
                        style={{ color: 'var(--ch-rose)' }}
                        onClick={() => verifyAccount(item.role, item.id, 'REJECTED')}
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (page === 'hospitals') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Hospitals</h2>
            <p>{hospitals.length} registered hospitals</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Hospital</th>
                <th>City &amp; License</th>
                <th>Doctors / Rx</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {hospitals.map(h => (
                <tr key={h.id}>
                  <td>
                    <strong>{h.name}</strong>
                  </td>
                  <td>
                    {h.city} · {h.licenseNumber}
                  </td>
                  <td>
                    {h._count?.doctors ?? 0} doctors · {h._count?.prescriptions ?? 0} Rx
                  </td>
                  <td>
                    <span className={`status-pill status-pill--${h.verificationStatus.toLowerCase()}`}>
                      {h.verificationStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (page === 'pharmacies') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Pharmacies</h2>
            <p>{pharmacies.length} registered pharmacies</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Pharmacy</th>
                <th>City &amp; License</th>
                <th>Inventory / Requests</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {pharmacies.map(ph => (
                <tr key={ph.id}>
                  <td>
                    <strong>{ph.name}</strong>
                  </td>
                  <td>
                    {ph.city} · {ph.licenseNumber}
                  </td>
                  <td>
                    {ph._count?.inventory ?? 0} items · {ph._count?.sharedRequests ?? 0} requests
                  </td>
                  <td>
                    <span className={`status-pill status-pill--${ph.verificationStatus.toLowerCase()}`}>
                      {ph.verificationStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (page === 'users') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Users and roles</h2>
            <p>{users.length} total accounts</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Manage</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                    <div style={{ color: 'var(--ch-slate)' }}>{u.email || u.phone}</div>
                  </td>
                  <td>{u.role}</td>
                  <td>
                    <span className={`status-pill status-pill--${u.accountStatus.toLowerCase()}`}>
                      {u.accountStatus}
                    </span>
                  </td>
                  <td style={{ display: 'flex', gap: 10 }}>
                    {u.role !== 'ADMIN' && (
                      <>
                        {u.accountStatus !== 'ACTIVE' && (
                          <button
                            type="button"
                            className="inline-link"
                            onClick={() => updateUserStatus(u.id, 'ACTIVE')}
                          >
                            Activate
                          </button>
                        )}
                        {u.accountStatus !== 'SUSPENDED' && (
                          <button
                            type="button"
                            className="inline-link"
                            style={{ color: 'var(--ch-rose)' }}
                            onClick={() => updateUserStatus(u.id, 'SUSPENDED')}
                          >
                            Suspend
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (page === 'analytics') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Prescription activity monitor</h2>
            <p>{prescriptions.length} recent digital prescriptions</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Doctor</th>
                <th>Patient</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {prescriptions.map(rx => (
                <tr key={rx.id}>
                  <td>
                    <strong>{rx.prescriptionCode}</strong>
                  </td>
                  <td>{rx.doctor?.user.name}</td>
                  <td>{rx.patient?.user.name}</td>
                  <td>
                    <span className={`status-pill status-pill--${rx.status.toLowerCase()}`}>
                      {rx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="welcome-banner">
        <div>
          <span className="eyebrow eyebrow--light">Administrator console</span>
          <h2>Platform overview</h2>
          <p>
            Verify hospital, doctor, and pharmacy accounts, monitor prescriptions, and manage
            platform access.
          </p>
        </div>
        <span className="welcome-mark" aria-hidden="true">
          ✚
        </span>
      </div>

      <div className="dashboard-actions">
        <h2>Platform statistics</h2>
        <div className="quick-action-grid">
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('registrations')}
          >
            <span className="quick-action__icon">
              <Icon name="check" />
            </span>
            <strong>Pending verifications ({stats?.pendingVerifications ?? 0})</strong>
            <span>→</span>
          </button>
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('hospitals')}
          >
            <span className="quick-action__icon">
              <Icon name="hospital" />
            </span>
            <strong>
              Hospitals ({stats?.hospitalsCount ?? 0}) · Doctors ({stats?.doctorsCount ?? 0})
            </strong>
            <span>→</span>
          </button>
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('pharmacies')}
          >
            <span className="quick-action__icon">
              <Icon name="pharmacy" />
            </span>
            <strong>
              Pharmacies ({stats?.pharmaciesCount ?? 0}) · Rx ({stats?.prescriptionsCount ?? 0})
            </strong>
            <span>→</span>
          </button>
        </div>
      </div>
    </>
  );
}
