'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import {
  AuthUser,
  MedicineInventoryItem,
  PharmacyProfile,
  PrescriptionShare,
  PrescriptionStatus
} from '@/lib/types';
import { Icon } from '@/components/Icons';
import { NotificationSettingsPanel } from '@/components/NotificationSettingsPanel';

const STATUS_OPTIONS: PrescriptionStatus[] = [
  'PENDING',
  'VERIFIED',
  'AVAILABLE',
  'UNAVAILABLE',
  'COMPLETED'
];

export function PharmacyDashboard({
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
  const [profile, setProfile] = useState<PharmacyProfile | null>(user.pharmacyProfile || null);
  const [inventory, setInventory] = useState<MedicineInventoryItem[]>([]);
  const [requests, setRequests] = useState<PrescriptionShare[]>([]);
  const [showAddMedicine, setShowAddMedicine] = useState(false);
  const [activeShare, setActiveShare] = useState<PrescriptionShare | null>(null);

  async function loadAll() {
    try {
      const [pRes, iRes, rRes] = await Promise.all([
        apiFetch<{ profile: PharmacyProfile }>('/api/pharmacy/profile'),
        apiFetch<{ items: MedicineInventoryItem[] }>('/api/pharmacy/inventory'),
        apiFetch<{ requests: PrescriptionShare[] }>('/api/pharmacy/requests')
      ]);
      setProfile(pRes.profile);
      setInventory(iRes.items);
      setRequests(rRes.requests);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load pharmacy data.', 'error');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAddMedicine(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await apiFetch('/api/pharmacy/inventory', {
        method: 'POST',
        body: JSON.stringify({
          medicineName: fd.get('medicineName'),
          genericName: fd.get('genericName'),
          dosageForm: fd.get('dosageForm'),
          strength: fd.get('strength'),
          quantity: Number(fd.get('quantity')),
          price: Number(fd.get('price')),
          currency: 'ETB'
        })
      });
      setShowAddMedicine(false);
      onToast('Medicine added to inventory.');
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to add medicine.', 'error');
    }
  }

  async function toggleAvailability(item: MedicineInventoryItem) {
    try {
      await apiFetch(`/api/pharmacy/inventory/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !item.isAvailable })
      });
      onToast(`${item.medicineName} marked ${!item.isAvailable ? 'available' : 'unavailable'}.`);
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update medicine.', 'error');
    }
  }

  async function handleRespondShare(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeShare) return;
    const fd = new FormData(e.currentTarget);
    try {
      await apiFetch(`/api/pharmacy/requests/${activeShare.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: fd.get('status'),
          pharmacyResponse: fd.get('pharmacyResponse')
        })
      });
      setActiveShare(null);
      onToast('Prescription status updated and patient notified.');
      loadAll();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update request.', 'error');
    }
  }

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      const res = await apiFetch<{ profile: PharmacyProfile }>('/api/pharmacy/profile', {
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
      onToast('Pharmacy profile updated.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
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
            <h2>Pharmacy profile</h2>
            <p>Keep your pharmacy details and location current for patient search.</p>
          </div>
          <span className="status-pill status-pill--verified">{profile?.verificationStatus}</span>
        </div>
        <form className="dashboard-form" onSubmit={handleSaveProfile}>
          <div className="form-field">
            <label>Pharmacy name</label>
            <input name="name" defaultValue={profile?.name || ''} required />
          </div>
          <div className="form-field">
            <label>Pharmacist / owner</label>
            <input name="contactName" defaultValue={profile?.contactName || ''} required />
          </div>
          <div className="form-field">
            <label>Phone</label>
            <input name="phone" defaultValue={profile?.phone || ''} required />
          </div>
          <div className="form-field">
            <label>City</label>
            <input name="city" defaultValue={profile?.city || ''} required />
          </div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label>Address</label>
            <input name="address" defaultValue={profile?.address || ''} required />
          </div>
          <button className="button button--blue ch-btn ch-btn--primary" type="submit">
            Save profile
          </button>
        </form>
      </section>
    );
  }

  if (page === 'inventory') {
    return (
      <>
        <section className="dash-panel ch-card">
          <div className="dash-panel__head">
            <div>
              <h2>Medicine inventory</h2>
              <p>{inventory.length} medicines listed</p>
            </div>
            <button
              type="button"
              className="button button--blue button--small ch-btn ch-btn--primary ch-btn--sm"
              onClick={() => setShowAddMedicine(true)}
            >
              Add medicine
            </button>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Stock &amp; Price</th>
                  <th>Availability</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>
                        {item.medicineName} {item.strength}
                      </strong>
                      <div style={{ color: 'var(--ch-slate)' }}>{item.dosageForm}</div>
                    </td>
                    <td>
                      {item.quantity} units · {item.currency} {item.price}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${item.isAvailable ? 'status-pill--available' : 'status-pill--unavailable'}`}
                      >
                        {item.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="inline-link"
                        onClick={() => toggleAvailability(item)}
                      >
                        Toggle availability
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {showAddMedicine && (
          <div className="modal-backdrop">
            <section className="modal" role="dialog" aria-modal="true">
              <div className="modal__header">
                <h2>Add medicine to inventory</h2>
                <button
                  type="button"
                  className="modal__close"
                  onClick={() => setShowAddMedicine(false)}
                >
                  ×
                </button>
              </div>
              <div className="modal__body">
                <form onSubmit={handleAddMedicine}>
                  <div className="form-field">
                    <label>Medicine name</label>
                    <input name="medicineName" required placeholder="Amoxicillin" />
                  </div>
                  <div className="form-field">
                    <label>Generic name (optional)</label>
                    <input name="genericName" placeholder="Amoxicillin Trihydrate" />
                  </div>
                  <div className="form-field">
                    <label>Dosage form</label>
                    <input name="dosageForm" defaultValue="Capsules" required />
                  </div>
                  <div className="form-field">
                    <label>Strength</label>
                    <input name="strength" required placeholder="500 mg" />
                  </div>
                  <div className="form-field">
                    <label>Quantity in stock</label>
                    <input name="quantity" type="number" min={0} defaultValue={30} required />
                  </div>
                  <div className="form-field">
                    <label>Price (ETB)</label>
                    <input name="price" type="number" min={0} step="0.01" defaultValue={150} required />
                  </div>
                  <div className="modal__actions">
                    <button type="submit" className="button button--blue ch-btn ch-btn--primary">
                      Save medicine
                    </button>
                    <button
                      type="button"
                      className="button button--quiet"
                      onClick={() => setShowAddMedicine(false)}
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

  if (page === 'requests') {
    return (
      <>
        <section className="dash-panel ch-card">
          <div className="dash-panel__head">
            <div>
              <h2>Prescription requests</h2>
              <p>{requests.length} prescriptions shared by patients</p>
            </div>
          </div>
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Prescription</th>
                  <th>Patient</th>
                  <th>Medicines</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.map(req => (
                  <tr key={req.id}>
                    <td>
                      <strong>{req.prescription?.prescriptionCode}</strong>
                      <div style={{ color: 'var(--ch-slate)' }}>
                        Dr. {req.prescription?.doctor?.user.name}
                      </div>
                    </td>
                    <td>
                      {req.patient?.user.name}
                      <div style={{ color: 'var(--ch-slate)' }}>{req.patient?.user.phone}</div>
                    </td>
                    <td>
                      {req.prescription?.items
                        .map(i => `${i.medicineName} ${i.strength} (x${i.quantity})`)
                        .join(', ')}
                    </td>
                    <td>
                      <span className={`status-pill status-pill--${req.status.toLowerCase()}`}>
                        {req.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="inline-link"
                        onClick={() => setActiveShare(req)}
                      >
                        Verify &amp; respond
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {activeShare && (
          <div className="modal-backdrop">
            <section className="modal" role="dialog" aria-modal="true">
              <div className="modal__header">
                <h2>Update {activeShare.prescription?.prescriptionCode}</h2>
                <button
                  type="button"
                  className="modal__close"
                  onClick={() => setActiveShare(null)}
                >
                  ×
                </button>
              </div>
              <div className="modal__body">
                <form onSubmit={handleRespondShare}>
                  <div className="form-field">
                    <label>Verification &amp; availability status</label>
                    <select name="status" defaultValue={activeShare.status}>
                      {STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Response to patient</label>
                    <textarea
                      name="pharmacyResponse"
                      rows={3}
                      defaultValue={activeShare.pharmacyResponse || ''}
                      placeholder="Confirm stock availability, total price, and pickup window..."
                    />
                  </div>
                  <div className="modal__actions">
                    <button type="submit" className="button button--blue ch-btn ch-btn--primary">
                      Send update to patient
                    </button>
                    <button
                      type="button"
                      className="button button--quiet"
                      onClick={() => setActiveShare(null)}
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
          <span className="eyebrow eyebrow--light">Pharmacy team</span>
          <h2>Welcome, {profile?.name || user.name}</h2>
          <p>
            Verify patient prescriptions, confirm medicine availability, and manage stock levels.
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
            onClick={() => onNavigatePage('requests')}
          >
            <span className="quick-action__icon">
              <Icon name="prescription" />
            </span>
            <strong>Prescription requests ({requests.length})</strong>
            <span>→</span>
          </button>
          <button
            type="button"
            className="quick-action"
            onClick={() => onNavigatePage('inventory')}
          >
            <span className="quick-action__icon">
              <Icon name="box" />
            </span>
            <strong>Medicine inventory ({inventory.length})</strong>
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
            <strong>Pharmacy profile</strong>
            <span>→</span>
          </button>
        </div>
      </div>
    </>
  );
}
