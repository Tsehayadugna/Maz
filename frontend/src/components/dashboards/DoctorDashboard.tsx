'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { AuthUser, PharmacyProfile, Prescription } from '@/lib/types';
import { Icon } from '@/components/Icons';
import { NotificationSettingsPanel } from '@/components/NotificationSettingsPanel';

interface PatientOption {
  id: string;
  user: { id: string; name: string; phone: string };
}

export function DoctorDashboard({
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
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [pharmacies, setPharmacies] = useState<PharmacyProfile[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const isAuthorized = Boolean(
    user.doctorProfile?.isAuthorized && user.doctorProfile?.verificationStatus === 'VERIFIED'
  );

  async function loadAll() {
    try {
      const [ptRes, rxRes, phRes] = await Promise.all([
        apiFetch<{ patients: PatientOption[] }>('/api/doctor/patients'),
        apiFetch<{ prescriptions: Prescription[] }>('/api/doctor/prescriptions'),
        apiFetch<{ pharmacies: PharmacyProfile[] }>('/api/doctor/pharmacies')
      ]);
      setPatients(ptRes.patients);
      setPrescriptions(rxRes.prescriptions);
      setPharmacies(phRes.pharmacies);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load doctor data.', 'error');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreatePrescription(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get('attachment') as File | null;
    let attachmentId: string | undefined;

    try {
      if (file && file.size > 0) {
        const uploadFd = new FormData();
        uploadFd.append('file', file);
        uploadFd.append('category', 'PRESCRIPTION_FILE');
        const upRes = await apiFetch<{ document: { id: string } }>('/api/files/upload', {
          method: 'POST',
          body: uploadFd
        });
        attachmentId = upRes.document.id;
      }

      await apiFetch('/api/doctor/prescriptions', {
        method: 'POST',
        body: JSON.stringify({
          patientId: fd.get('patientId'),
          diagnosis: fd.get('diagnosis'),
          notes: fd.get('notes'),
          attachmentId,
          items: [
            {
              medicineName: fd.get('medicineName'),
              strength: fd.get('strength'),
              dosageInstructions: fd.get('dosageInstructions'),
              durationDays: Number(fd.get('durationDays') || 7),
              quantity: Number(fd.get('quantity') || 1)
            }
          ]
        })
      });

      setShowCreateModal(false);
      onToast('Digital prescription created and issued to patient.');
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to issue prescription.', 'error');
    }
  }

  if (page === 'notifications' || page === 'settings') {
    return <NotificationSettingsPanel user={user} onToast={onToast} mode={page} />;
  }

  if (page === 'patients') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Patients</h2>
            <p>{patients.length} registered patients</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Phone</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {patients.map(p => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.user.name}</strong>
                  </td>
                  <td>{p.user.phone}</td>
                  <td>
                    <button
                      type="button"
                      className="inline-link"
                      disabled={!isAuthorized}
                      onClick={() => setShowCreateModal(true)}
                    >
                      Issue prescription
                    </button>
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
            <h2>Connected pharmacies</h2>
            <p>{pharmacies.length} verified pharmacies</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Pharmacy</th>
                <th>Location</th>
                <th>Phone</th>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (page === 'prescriptions') {
    return (
      <>
        <section className="dash-panel ch-card">
          <div className="dash-panel__head">
            <div>
              <h2>Prescription history</h2>
              <p>{prescriptions.length} digital prescriptions issued</p>
            </div>
            <button
              type="button"
              className="button button--blue button--small ch-btn ch-btn--primary ch-btn--sm"
              disabled={!isAuthorized}
              onClick={() => setShowCreateModal(true)}
            >
              Create prescription
            </button>
          </div>
          {!isAuthorized && (
            <div className="form-message" style={{ margin: 16 }}>
              Only verified, authorized doctors can create and issue digital prescriptions.
            </div>
          )}
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Patient</th>
                  <th>Medicines</th>
                  <th>Status</th>
                  <th>File</th>
                </tr>
              </thead>
              <tbody>
                {prescriptions.map(rx => (
                  <tr key={rx.id}>
                    <td>
                      <strong>{rx.prescriptionCode}</strong>
                    </td>
                    <td>{rx.patient?.user.name}</td>
                    <td>
                      {rx.items
                        .map(i => `${i.medicineName} ${i.strength} (${i.dosageInstructions})`)
                        .join('; ')}
                    </td>
                    <td>
                      <span className={`status-pill status-pill--${rx.status.toLowerCase()}`}>
                        {rx.status}
                      </span>
                    </td>
                    <td>
                      {rx.attachmentId ? (
                        <a
                          href={`/api/files/${rx.attachmentId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-link"
                        >
                          View file
                        </a>
                      ) : (
                        'Digital'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {showCreateModal && (
          <div className="modal-backdrop">
            <section className="modal" role="dialog" aria-modal="true">
              <div className="modal__header">
                <h2>Create digital prescription</h2>
                <button
                  type="button"
                  className="modal__close"
                  onClick={() => setShowCreateModal(false)}
                >
                  ×
                </button>
              </div>
              <div className="modal__body">
                <form onSubmit={handleCreatePrescription}>
                  <div className="form-field">
                    <label>Patient</label>
                    <select name="patientId" required>
                      <option value="">Select patient...</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.user.name} ({p.user.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Diagnosis</label>
                    <input name="diagnosis" placeholder="e.g. Bacterial infection" />
                  </div>
                  <div className="form-field">
                    <label>Medicine name</label>
                    <input name="medicineName" required placeholder="Amoxicillin" />
                  </div>
                  <div className="form-field">
                    <label>Strength</label>
                    <input name="strength" required placeholder="500 mg" />
                  </div>
                  <div className="form-field">
                    <label>Dosage instructions</label>
                    <input
                      name="dosageInstructions"
                      required
                      placeholder="1 capsule every 8 hours"
                    />
                  </div>
                  <div className="form-field">
                    <label>Quantity</label>
                    <input name="quantity" type="number" min={1} defaultValue={21} required />
                  </div>
                  <div className="form-field">
                    <label>Duration (days)</label>
                    <input name="durationDays" type="number" min={1} defaultValue={7} required />
                  </div>
                  <div className="form-field">
                    <label>Notes</label>
                    <input name="notes" placeholder="Take after meals" />
                  </div>
                  <div className="form-field">
                    <label>Prescription attachment (optional PDF/JPG/PNG)</label>
                    <input name="attachment" type="file" accept=".pdf,.jpg,.jpeg,.png" />
                  </div>
                  <div className="modal__actions">
                    <button type="submit" className="button button--blue ch-btn ch-btn--primary">
                      Issue prescription
                    </button>
                    <button
                      type="button"
                      className="button button--quiet"
                      onClick={() => setShowCreateModal(false)}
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

  return (
    <>
      <div className="welcome-banner">
        <div>
          <span className="eyebrow eyebrow--light">
            Doctor · {isAuthorized ? 'Verified & Authorized' : 'Authorization Pending'}
          </span>
          <h2>Welcome, {user.name}</h2>
          <p>
            {user.doctorProfile?.hospital
              ? `Affiliated with ${user.doctorProfile.hospital.name}. `
              : ''}
            Create digital prescriptions and track pharmacy fulfillment.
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
            onClick={() => onNavigatePage('prescriptions')}
          >
            <span className="quick-action__icon">
              <Icon name="prescription" />
            </span>
            <strong>Prescriptions ({prescriptions.length})</strong>
            <span>→</span>
          </button>
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('patients')}
          >
            <span className="quick-action__icon">
              <Icon name="people" />
            </span>
            <strong>Patients ({patients.length})</strong>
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
            <strong>Connected pharmacies</strong>
            <span>→</span>
          </button>
        </div>
      </div>
    </>
  );
}
