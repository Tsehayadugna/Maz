'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { AuthUser, HospitalProfile, PharmacyProfile, Prescription } from '@/lib/types';
import { Icon } from '@/components/Icons';
import { NotificationSettingsPanel } from '@/components/NotificationSettingsPanel';

interface HospitalDoctorRow {
  id: string;
  licenseNumber: string;
  specialty: string;
  verificationStatus: string;
  isAuthorized: boolean;
  user: { id: string; name: string; email: string; phone: string; accountStatus: string };
}

interface HospitalPatientRow {
  id: string;
  city?: string | null;
  user: { id: string; name: string; email?: string | null; phone: string; accountStatus: string };
}

export function HospitalDashboard({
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
  const [profile, setProfile] = useState<HospitalProfile | null>(user.hospitalProfile || null);
  const [doctors, setDoctors] = useState<HospitalDoctorRow[]>([]);
  const [patients, setPatients] = useState<HospitalPatientRow[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [pharmacies, setPharmacies] = useState<PharmacyProfile[]>([]);

  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [showPatientModal, setShowPatientModal] = useState(false);

  async function loadAll() {
    try {
      const [pRes, dRes, ptRes, rxRes, phRes] = await Promise.all([
        apiFetch<{ profile: HospitalProfile }>('/api/hospital/profile'),
        apiFetch<{ doctors: HospitalDoctorRow[] }>('/api/hospital/doctors'),
        apiFetch<{ patients: HospitalPatientRow[] }>('/api/hospital/patients'),
        apiFetch<{ prescriptions: Prescription[] }>('/api/hospital/prescriptions'),
        apiFetch<{ pharmacies: PharmacyProfile[] }>('/api/hospital/pharmacies')
      ]);
      setProfile(pRes.profile);
      setDoctors(dRes.doctors);
      setPatients(ptRes.patients);
      setPrescriptions(rxRes.prescriptions);
      setPharmacies(phRes.pharmacies);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load hospital data.', 'error');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      const res = await apiFetch<{ profile: HospitalProfile }>('/api/hospital/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: fd.get('name'),
          contactName: fd.get('contactName'),
          phone: fd.get('phone'),
          city: fd.get('city'),
          address: fd.get('address')
        })
      });
      setProfile(res.profile);
      onToast('Hospital profile updated.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    }
  }

  async function handleAddDoctor(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await apiFetch('/api/hospital/doctors', {
        method: 'POST',
        body: JSON.stringify({
          name: fd.get('name'),
          email: fd.get('email'),
          phone: fd.get('phone'),
          licenseNumber: fd.get('licenseNumber'),
          specialty: fd.get('specialty'),
          password: fd.get('password'),
          authorizeImmediately: fd.get('authorizeImmediately') === 'on'
        })
      });
      setShowDoctorModal(false);
      onToast('Doctor registered and affiliated with your hospital.');
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to register doctor.', 'error');
    }
  }

  async function toggleDoctorAuth(doctorId: string, nextAuth: boolean) {
    try {
      await apiFetch(`/api/hospital/doctors/${doctorId}/authorize`, {
        method: 'PATCH',
        body: JSON.stringify({ isAuthorized: nextAuth })
      });
      onToast(nextAuth ? 'Doctor authorized to issue prescriptions.' : 'Doctor authorization paused.');
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  }

  async function handleAddPatient(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await apiFetch('/api/hospital/patients', {
        method: 'POST',
        body: JSON.stringify({
          name: fd.get('name'),
          phone: fd.get('phone'),
          email: fd.get('email'),
          city: fd.get('city')
        })
      });
      setShowPatientModal(false);
      onToast('Patient added to hospital registry.');
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to add patient.', 'error');
    }
  }

  if (page === 'notifications' || page === 'settings') {
    return <NotificationSettingsPanel user={user} onToast={onToast} mode={page} />;
  }

  if (page === 'profile') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Hospital information</h2>
            <p>Manage details shown to doctors, pharmacies, and patients.</p>
          </div>
          <span className="status-pill status-pill--verified">{profile?.verificationStatus}</span>
        </div>
        <form className="dashboard-form" onSubmit={handleSaveProfile}>
          <div className="form-field">
            <label htmlFor="hosp-name">Hospital name</label>
            <input id="hosp-name" name="name" defaultValue={profile?.name || ''} required />
          </div>
          <div className="form-field">
            <label htmlFor="hosp-contact">Administrator contact</label>
            <input
              id="hosp-contact"
              name="contactName"
              defaultValue={profile?.contactName || ''}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="hosp-phone">Phone</label>
            <input id="hosp-phone" name="phone" defaultValue={profile?.phone || ''} required />
          </div>
          <div className="form-field">
            <label htmlFor="hosp-city">City</label>
            <input id="hosp-city" name="city" defaultValue={profile?.city || ''} required />
          </div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="hosp-address">Address</label>
            <input
              id="hosp-address"
              name="address"
              defaultValue={profile?.address || ''}
              required
            />
          </div>
          <button className="button button--blue ch-btn ch-btn--primary" type="submit">
            Save hospital profile
          </button>
        </form>
      </section>
    );
  }

  if (page === 'doctors') {
    return (
      <>
        <section className="dash-panel ch-card">
          <div className="dash-panel__head">
            <div>
              <h2>Affiliated doctors</h2>
              <p>{doctors.length} clinicians registered under {profile?.name}</p>
            </div>
            <button
              type="button"
              className="button button--blue button--small ch-btn ch-btn--primary ch-btn--sm"
              onClick={() => setShowDoctorModal(true)}
            >
              Register doctor
            </button>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>License &amp; Specialty</th>
                  <th>Authorization</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map(doc => (
                  <tr key={doc.id}>
                    <td>
                      <strong>{doc.user.name}</strong>
                      <div style={{ color: 'var(--ch-slate)' }}>{doc.user.email}</div>
                    </td>
                    <td>
                      {doc.licenseNumber} · {doc.specialty}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${doc.isAuthorized ? 'status-pill--verified' : 'status-pill--pending'}`}
                      >
                        {doc.isAuthorized ? 'Authorized' : 'Pending'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="inline-link"
                        onClick={() => toggleDoctorAuth(doc.id, !doc.isAuthorized)}
                      >
                        {doc.isAuthorized ? 'Revoke' : 'Authorize'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {showDoctorModal && (
          <div className="modal-backdrop">
            <section className="modal" role="dialog" aria-modal="true">
              <div className="modal__header">
                <h2>Register affiliated doctor</h2>
                <button
                  type="button"
                  className="modal__close"
                  onClick={() => setShowDoctorModal(false)}
                >
                  ×
                </button>
              </div>
              <div className="modal__body">
                <form onSubmit={handleAddDoctor}>
                  <div className="form-field">
                    <label>Doctor full name</label>
                    <input name="name" required placeholder="Dr. Abebe Kebede" />
                  </div>
                  <div className="form-field">
                    <label>Email</label>
                    <input name="email" type="email" required />
                  </div>
                  <div className="form-field">
                    <label>Phone</label>
                    <input name="phone" type="tel" required />
                  </div>
                  <div className="form-field">
                    <label>Medical license number</label>
                    <input name="licenseNumber" required />
                  </div>
                  <div className="form-field">
                    <label>Specialty</label>
                    <input name="specialty" defaultValue="General Practice" required />
                  </div>
                  <div className="form-field">
                    <label>Initial password</label>
                    <input name="password" type="password" minLength={8} required />
                  </div>
                  <label className="check-label">
                    <input type="checkbox" name="authorizeImmediately" defaultChecked />
                    Authorize doctor immediately to issue prescriptions
                  </label>
                  <div className="modal__actions">
                    <button type="submit" className="button button--blue ch-btn ch-btn--primary">
                      Register doctor
                    </button>
                    <button
                      type="button"
                      className="button button--quiet"
                      onClick={() => setShowDoctorModal(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </section>
          </div>
        )}
      </>
    );
  }

  if (page === 'patients') {
    return (
      <>
        <section className="dash-panel ch-card">
          <div className="dash-panel__head">
            <div>
              <h2>Hospital patients</h2>
              <p>{patients.length} patients</p>
            </div>
            <button
              type="button"
              className="button button--blue button--small ch-btn ch-btn--primary ch-btn--sm"
              onClick={() => setShowPatientModal(true)}
            >
              Add patient
            </button>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Phone</th>
                  <th>City</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {patients.map(p => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.user.name}</strong>
                    </td>
                    <td>{p.user.phone}</td>
                    <td>{p.city || 'Addis Ababa'}</td>
                    <td>
                      <span className="status-pill status-pill--active">{p.user.accountStatus}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {showPatientModal && (
          <div className="modal-backdrop">
            <section className="modal" role="dialog" aria-modal="true">
              <div className="modal__header">
                <h2>Add hospital patient</h2>
                <button
                  type="button"
                  className="modal__close"
                  onClick={() => setShowPatientModal(false)}
                >
                  ×
                </button>
              </div>
              <div className="modal__body">
                <form onSubmit={handleAddPatient}>
                  <div className="form-field">
                    <label>Full name</label>
                    <input name="name" required />
                  </div>
                  <div className="form-field">
                    <label>Phone number</label>
                    <input name="phone" type="tel" required />
                  </div>
                  <div className="form-field">
                    <label>Email (optional)</label>
                    <input name="email" type="email" />
                  </div>
                  <div className="form-field">
                    <label>City</label>
                    <input name="city" defaultValue="Addis Ababa" />
                  </div>
                  <div className="modal__actions">
                    <button type="submit" className="button button--blue ch-btn ch-btn--primary">
                      Save patient
                    </button>
                    <button
                      type="button"
                      className="button button--quiet"
                      onClick={() => setShowPatientModal(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </section>
          </div>
        )}
      </>
    );
  }

  if (page === 'prescriptions') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Hospital prescription activities</h2>
            <p>{prescriptions.length} digital prescriptions issued by your doctors</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Doctor &amp; Patient</th>
                <th>Medicines</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {prescriptions.map(rx => (
                <tr key={rx.id}>
                  <td>
                    <strong>{rx.prescriptionCode}</strong>
                  </td>
                  <td>
                    {rx.doctor?.user.name} → {rx.patient?.user.name}
                  </td>
                  <td>{rx.items.map(i => `${i.medicineName} ${i.strength}`).join(', ')}</td>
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

  if (page === 'pharmacies') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Verified pharmacies</h2>
            <p>{pharmacies.length} connected pharmacies</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Pharmacy</th>
                <th>Location</th>
                <th>Phone</th>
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
                    {ph.address}, {ph.city}
                  </td>
                  <td>{ph.phone}</td>
                  <td>
                    <span className="status-pill status-pill--verified">{ph.verificationStatus}</span>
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
          <span className="eyebrow eyebrow--light">Hospital team</span>
          <h2>Welcome, {profile?.name || user.name}</h2>
          <p>
            Manage affiliated doctors, authorize clinicians, and monitor prescription activities.
          </p>
        </div>
        <span className="welcome-mark" aria-hidden="true">
          ✚
        </span>
      </div>

      <div className="dashboard-actions">
        <h2>Quick actions</h2>
        <div className="quick-action-grid">
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('doctors')}
          >
            <span className="quick-action__icon">
              <Icon name="patient" />
            </span>
            <strong>Manage doctors ({doctors.length})</strong>
            <span>→</span>
          </button>
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('prescriptions')}
          >
            <span className="quick-action__icon">
              <Icon name="prescription" />
            </span>
            <strong>Prescription activity ({prescriptions.length})</strong>
            <span>→</span>
          </button>
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('profile')}
          >
            <span className="quick-action__icon">
              <Icon name="hospital" />
            </span>
            <strong>Hospital profile</strong>
            <span>→</span>
          </button>
        </div>
      </div>
    </>
  );
}
