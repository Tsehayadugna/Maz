'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import {
  AuthUser,
  MedicineInventoryItem,
  PharmacyProfile,
  Prescription,
  PrescriptionShare
} from '@/lib/types';
import { Icon } from '@/components/Icons';
import { NotificationSettingsPanel } from '@/components/NotificationSettingsPanel';

export function PatientDashboard({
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
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [pharmacies, setPharmacies] = useState<PharmacyProfile[]>([]);
  const [medicines, setMedicines] = useState<MedicineInventoryItem[]>([]);
  const [requests, setRequests] = useState<PrescriptionShare[]>([]);
  const [cityFilter, setCityFilter] = useState('');
  const [medFilter, setMedFilter] = useState('');
  const [sharingRx, setSharingRx] = useState<Prescription | null>(null);

  async function loadAll() {
    try {
      const [rxRes, phRes, medRes, reqRes] = await Promise.all([
        apiFetch<{ prescriptions: Prescription[] }>('/api/patient/prescriptions'),
        apiFetch<{ pharmacies: PharmacyProfile[] }>('/api/patient/pharmacies'),
        apiFetch<{ medicines: MedicineInventoryItem[] }>('/api/patient/medicines'),
        apiFetch<{ requests: PrescriptionShare[] }>('/api/patient/requests')
      ]);
      setPrescriptions(rxRes.prescriptions);
      setPharmacies(phRes.pharmacies);
      setMedicines(medRes.medicines);
      setRequests(reqRes.requests);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load patient data.', 'error');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function searchPharmacies(e: React.FormEvent) {
    e.preventDefault();
    try {
      const params = new URLSearchParams();
      if (cityFilter) params.set('city', cityFilter);
      if (medFilter) params.set('medicine', medFilter);
      const res = await apiFetch<{ pharmacies: PharmacyProfile[] }>(
        `/api/patient/pharmacies?${params.toString()}`
      );
      setPharmacies(res.pharmacies);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Search failed.', 'error');
    }
  }

  async function searchMedicines(e: React.FormEvent) {
    e.preventDefault();
    try {
      const params = new URLSearchParams();
      if (medFilter) params.set('q', medFilter);
      if (cityFilter) params.set('city', cityFilter);
      const res = await apiFetch<{ medicines: MedicineInventoryItem[] }>(
        `/api/patient/medicines?${params.toString()}`
      );
      setMedicines(res.medicines);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Medicine search failed.', 'error');
    }
  }

  async function handleSharePrescription(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sharingRx) return;
    const fd = new FormData(e.currentTarget);
    const pharmacyId = String(fd.get('pharmacyId') || '');
    try {
      await apiFetch(`/api/patient/prescriptions/${sharingRx.id}/share`, {
        method: 'POST',
        body: JSON.stringify({ pharmacyId })
      });
      setSharingRx(null);
      onToast('Prescription securely shared with pharmacy.');
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to share prescription.', 'error');
    }
  }

  if (page === 'notifications' || page === 'settings') {
    return <NotificationSettingsPanel user={user} onToast={onToast} mode={page} />;
  }

  if (page === 'prescriptions') {
    return (
      <>
        <section className="dash-panel ch-card">
          <div className="dash-panel__head">
            <div>
              <h2>My digital prescriptions</h2>
              <p>{prescriptions.length} prescriptions issued by verified doctors</p>
            </div>
          </div>
          {prescriptions.length === 0 ? (
            <div className="empty-state">
              <strong>No prescriptions yet</strong>
              <span>Digital prescriptions issued by your doctor will appear here.</span>
            </div>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Doctor &amp; Hospital</th>
                    <th>Medicines</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map(rx => (
                    <tr key={rx.id}>
                      <td>
                        <strong>{rx.prescriptionCode}</strong>
                      </td>
                      <td>
                        {rx.doctor?.user.name}
                        <div style={{ color: 'var(--ch-slate)' }}>{rx.hospital?.name || ''}</div>
                      </td>
                      <td>
                        {rx.items
                          .map(i => `${i.medicineName} ${i.strength} · ${i.dosageInstructions}`)
                          .join('; ')}
                      </td>
                      <td>
                        <span className={`status-pill status-pill--${rx.status.toLowerCase()}`}>
                          {rx.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="inline-link"
                          onClick={() => setSharingRx(rx)}
                        >
                          Share with pharmacy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {sharingRx && (
          <div className="modal-backdrop">
            <section className="modal" role="dialog" aria-modal="true">
              <div className="modal__header">
                <h2>Share {sharingRx.prescriptionCode}</h2>
                <button
                  type="button"
                  className="modal__close"
                  onClick={() => setSharingRx(null)}
                >
                  ×
                </button>
              </div>
              <div className="modal__body">
                <form onSubmit={handleSharePrescription}>
                  <div className="form-field">
                    <label>Select a verified pharmacy</label>
                    <select name="pharmacyId" required>
                      <option value="">Choose pharmacy...</option>
                      {pharmacies.map(ph => (
                        <option key={ph.id} value={ph.id}>
                          {ph.name} — {ph.city} ({ph.address})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="modal__actions">
                    <button type="submit" className="button button--blue ch-btn ch-btn--primary">
                      Share prescription securely
                    </button>
                    <button
                      type="button"
                      className="button button--quiet"
                      onClick={() => setSharingRx(null)}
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

  if (page === 'pharmacies') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Search pharmacies by medicine &amp; location</h2>
            <p>{pharmacies.length} verified pharmacies found</p>
          </div>
        </div>
        <form
          onSubmit={searchPharmacies}
          style={{ display: 'flex', gap: 12, padding: 18, flexWrap: 'wrap' }}
        >
          <input
            placeholder="Location or city (e.g. Addis Ababa)"
            value={cityFilter}
            onChange={e => setCityFilter(e.target.value)}
            style={{ flex: 1, minWidth: 180, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--ch-line-strong)' }}
          />
          <input
            placeholder="Medicine name (e.g. Amoxicillin)"
            value={medFilter}
            onChange={e => setMedFilter(e.target.value)}
            style={{ flex: 1, minWidth: 180, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--ch-line-strong)' }}
          />
          <button type="submit" className="button button--blue button--small ch-btn ch-btn--primary">
            Search pharmacies
          </button>
        </form>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Pharmacy</th>
                <th>Location</th>
                <th>Available stock sample</th>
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
                  <td>
                    {ph.inventory && ph.inventory.length > 0
                      ? ph.inventory
                          .map(m => `${m.medicineName} ${m.strength} (${m.currency} ${m.price})`)
                          .join(', ')
                      : 'Verified partner'}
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

  if (page === 'medicines') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Search medicines</h2>
            <p>{medicines.length} available medicines across verified pharmacies</p>
          </div>
        </div>
        <form
          onSubmit={searchMedicines}
          style={{ display: 'flex', gap: 12, padding: 18, flexWrap: 'wrap' }}
        >
          <input
            placeholder="Medicine name..."
            value={medFilter}
            onChange={e => setMedFilter(e.target.value)}
            style={{ flex: 1, minWidth: 180, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--ch-line-strong)' }}
          />
          <input
            placeholder="City..."
            value={cityFilter}
            onChange={e => setCityFilter(e.target.value)}
            style={{ flex: 1, minWidth: 160, padding: '10px 12px', borderRadius: 10, border: '1px solid var(--ch-line-strong)' }}
          />
          <button type="submit" className="button button--blue button--small ch-btn ch-btn--primary">
            Search medicines
          </button>
        </form>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Pharmacy &amp; Location</th>
                <th>Price &amp; Stock</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {medicines.map(m => (
                <tr key={m.id}>
                  <td>
                    <strong>
                      {m.medicineName} {m.strength}
                    </strong>
                    <div style={{ color: 'var(--ch-slate)' }}>{m.dosageForm}</div>
                  </td>
                  <td>
                    {m.pharmacy?.name} ({m.pharmacy?.city})
                  </td>
                  <td>
                    {m.currency} {m.price} · {m.quantity} in stock
                  </td>
                  <td>
                    <span className="status-pill status-pill--available">Available</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (page === 'requests') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>My shared prescription requests</h2>
            <p>Track verification and medicine availability status</p>
          </div>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Prescription</th>
                <th>Pharmacy</th>
                <th>Pharmacy response</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.map(req => (
                <tr key={req.id}>
                  <td>
                    <strong>{req.prescription?.prescriptionCode}</strong>
                  </td>
                  <td>
                    {req.pharmacy?.name} ({req.pharmacy?.city})
                  </td>
                  <td>{req.pharmacyResponse || 'Awaiting pharmacy review'}</td>
                  <td>
                    <span className={`status-pill status-pill--${req.status.toLowerCase()}`}>
                      {req.status}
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
          <span className="eyebrow eyebrow--light">Patient</span>
          <h2>Welcome, {user.name.split(' ')[0]}</h2>
          <p>
            View digital prescriptions, find pharmacies with available medicines, and track updates.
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
            <strong>My prescriptions ({prescriptions.length})</strong>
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
            <strong>Find pharmacies</strong>
            <span>→</span>
          </button>
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('requests')}
          >
            <span className="quick-action__icon">
              <Icon name="clock" />
            </span>
            <strong>Track requests ({requests.length})</strong>
            <span>→</span>
          </button>
        </div>
      </div>
    </>
  );
}
