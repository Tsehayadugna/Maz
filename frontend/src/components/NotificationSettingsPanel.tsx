'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { AuthUser, NotificationItem } from '@/lib/types';

export function NotificationSettingsPanel({
  user,
  onToast,
  mode = 'settings'
}: {
  user: AuthUser;
  onToast: (msg: string, kind?: 'success' | 'error') => void;
  mode?: 'notifications' | 'settings';
}) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [whatsappNumber, setWhatsappNumber] = useState(user.whatsappNumber || user.phone || '');
  const [whatsappOptIn, setWhatsappOptIn] = useState(Boolean(user.whatsappOptIn));
  const [notifyPrescriptionUpdates, setNotifyPrescriptionUpdates] = useState(
    user.notifyPrescriptionUpdates ?? true
  );
  const [notifyAvailability, setNotifyAvailability] = useState(user.notifyAvailability ?? true);
  const [notifyPickupReminders, setNotifyPickupReminders] = useState(
    user.notifyPickupReminders ?? false
  );
  const [notifyAnnouncements, setNotifyAnnouncements] = useState(
    user.notifyAnnouncements ?? false
  );
  const [saving, setSaving] = useState(false);

  async function loadNotifications() {
    try {
      const res = await apiFetch<{ notifications: NotificationItem[] }>('/api/notifications');
      setNotifications(res.notifications);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  async function savePreferences() {
    setSaving(true);
    try {
      await apiFetch('/api/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          whatsappNumber,
          whatsappOptIn,
          notifyPrescriptionUpdates,
          notifyAvailability,
          notifyPickupReminders,
          notifyAnnouncements
        })
      });
      onToast('Notification and WhatsApp preferences saved.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save preferences.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function testWhatsApp() {
    try {
      const res = await apiFetch<{ result: { delivered: boolean; mode: string; error?: string } }>(
        '/api/auth/whatsapp/test',
        {
          method: 'POST',
          body: JSON.stringify({ whatsappNumber })
        }
      );
      if (res.result.delivered) {
        onToast(`WhatsApp ${res.result.mode} message dispatched to ${whatsappNumber}.`);
      } else {
        onToast(res.result.error || 'WhatsApp dispatch failed.', 'error');
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'WhatsApp test failed.', 'error');
    }
  }

  async function markRead(id: string) {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' }).catch(() => {});
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, status: 'READ' } : n)));
  }

  if (mode === 'notifications') {
    return (
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Notifications</h2>
            <p>{notifications.length} recent updates (In-App &amp; WhatsApp)</p>
          </div>
          <button
            type="button"
            className="button button--quiet button--small"
            onClick={loadNotifications}
          >
            Refresh
          </button>
        </div>
        {notifications.length === 0 ? (
          <div className="empty-state">
            <strong>No notifications yet</strong>
            <span>Prescription and availability updates will appear here.</span>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Update</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map(item => (
                  <tr key={item.id}>
                    <td>
                      <span className="status-pill">{item.channel}</span>
                    </td>
                    <td>
                      <strong>{item.title}</strong>
                      <div style={{ color: 'var(--ch-slate)', marginTop: 4 }}>{item.message}</div>
                    </td>
                    <td>
                      <span className="status-pill">{item.status}</span>
                    </td>
                    <td>
                      {item.status !== 'READ' && (
                        <button
                          type="button"
                          className="inline-link"
                          onClick={() => markRead(item.id)}
                        >
                          Mark read
                        </button>
                      )}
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

  return (
    <div className="dashboard-lower">
      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>Notification preferences</h2>
            <p>Choose which updates you want to receive.</p>
          </div>
        </div>
        <div className="settings-list">
          <label className="setting-row">
            <span>
              <strong>Prescription updates</strong>
              <small>When a prescription is issued, verified, or completed</small>
            </span>
            <input
              type="checkbox"
              checked={notifyPrescriptionUpdates}
              onChange={e => setNotifyPrescriptionUpdates(e.target.checked)}
            />
          </label>
          <label className="setting-row">
            <span>
              <strong>Pharmacy availability</strong>
              <small>When a pharmacy confirms stock availability</small>
            </span>
            <input
              type="checkbox"
              checked={notifyAvailability}
              onChange={e => setNotifyAvailability(e.target.checked)}
            />
          </label>
          <label className="setting-row">
            <span>
              <strong>Pickup reminders</strong>
              <small>Reminders for prescriptions ready for pickup</small>
            </span>
            <input
              type="checkbox"
              checked={notifyPickupReminders}
              onChange={e => setNotifyPickupReminders(e.target.checked)}
            />
          </label>
          <label className="setting-row">
            <span>
              <strong>Network announcements</strong>
              <small>Important Mazezha service and account updates</small>
            </span>
            <input
              type="checkbox"
              checked={notifyAnnouncements}
              onChange={e => setNotifyAnnouncements(e.target.checked)}
            />
          </label>
        </div>
        <button
          className="button button--blue ch-btn ch-btn--primary"
          type="button"
          onClick={savePreferences}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Save preferences'}
        </button>
      </section>

      <section className="dash-panel ch-card">
        <div className="dash-panel__head">
          <div>
            <h2>WhatsApp Business integration</h2>
            <p>Receive real-time prescription &amp; stock updates on WhatsApp.</p>
          </div>
          <span className={`status-pill ${whatsappOptIn ? 'status-pill--active' : ''}`}>
            {whatsappOptIn ? 'Enabled' : 'Opted out'}
          </span>
        </div>
        <div className="settings-list">
          <label className="setting-row">
            <span>
              <strong>Enable WhatsApp notifications</strong>
              <small>Send status alerts via WhatsApp Business API</small>
            </span>
            <input
              type="checkbox"
              checked={whatsappOptIn}
              onChange={e => setWhatsappOptIn(e.target.checked)}
            />
          </label>
        </div>
        <div className="form-field">
          <label htmlFor="whatsapp-number">WhatsApp number</label>
          <input
            id="whatsapp-number"
            type="tel"
            value={whatsappNumber}
            onChange={e => setWhatsappNumber(e.target.value)}
            placeholder="+251 911 000 000"
          />
        </div>
        <div style={{ display: 'flex', gap: 10, paddingInline: 19, flexWrap: 'wrap' }}>
          <button
            className="button button--blue ch-btn ch-btn--primary"
            type="button"
            onClick={savePreferences}
          >
            Save WhatsApp settings
          </button>
          <button className="button button--quiet" type="button" onClick={testWhatsApp}>
            Send test message
          </button>
        </div>
      </section>
    </div>
  );
}
