import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app';
import { hashPassword, signToken, verifyPassword, verifyToken } from '../src/lib/auth';
import { normalizeWhatsAppNumber, sendWhatsAppMessage } from '../src/services/whatsapp';
import {
  generateRawVerificationToken,
  hashVerificationToken
} from '../src/services/emailVerification';
import { buildConfirmationEmailHtml } from '../src/services/email';

function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  return new Promise<{ server: http.Server; baseUrl: string }>(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('Password hashing and JWT verification work', async () => {
  const hash = await hashPassword('SecurePass123!');
  assert.equal(await verifyPassword('SecurePass123!', hash), true);
  assert.equal(await verifyPassword('WrongPass', hash), false);

  const token = signToken({ userId: 'user_123', role: 'DOCTOR' });
  const decoded = verifyToken(token);
  assert.equal(decoded.userId, 'user_123');
  assert.equal(decoded.role, 'DOCTOR');
});

test('WhatsApp service normalizes phone numbers and dispatches in preview mode', async () => {
  assert.equal(normalizeWhatsAppNumber('+251 911-000-104'), '251911000104');
  const res = await sendWhatsAppMessage('+251911000104', 'Prescription RX-1048 is ready.');
  assert.equal(res.delivered, true);
  assert.equal(res.mode, 'preview');
});

test('API rejects public admin registration and enforces authentication on protected portals', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);

    const adminReg = await fetch(`${baseUrl}/api/auth/register/admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rogue Admin',
        phone: '+251900000000',
        password: 'Password123!'
      })
    });
    assert.equal(adminReg.status, 403);

    for (const protectedPath of [
      '/api/hospital/doctors',
      '/api/doctor/prescriptions',
      '/api/pharmacy/inventory',
      '/api/patient/prescriptions',
      '/api/admin/stats'
    ]) {
      const res = await fetch(`${baseUrl}${protectedPath}`);
      assert.equal(res.status, 401, `${protectedPath} should require auth`);
    }

    // Verify email confirmation is disabled and redirects to /signin
    const verifyRes = await fetch(`${baseUrl}/api/auth/verify-email?token=bad`, {
      redirect: 'manual'
    });
    assert.equal(verifyRes.status, 302);
    assert.match(verifyRes.headers.get('location') || '', /\/signin$/);

    const resendRes = await fetch(`${baseUrl}/api/auth/resend-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'patient@mazezha.demo' })
    });
    assert.equal(resendRes.status, 410);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

test('Email verification tokens are cryptographically unique, hashed, and render Mazezha confirmation HTML', () => {
  const tokenA = generateRawVerificationToken();
  const tokenB = generateRawVerificationToken();
  assert.equal(tokenA.length, 64);
  assert.notEqual(tokenA, tokenB);

  const hashA = hashVerificationToken(tokenA);
  assert.equal(hashA.length, 64);
  assert.notEqual(hashA, tokenA);
  assert.equal(hashA, hashVerificationToken(tokenA));

  const html = buildConfirmationEmailHtml({
    recipientName: 'Dr. Hana Tesfaye',
    roleLabel: 'Doctor',
    confirmationUrl: `http://localhost:3000/api/auth/verify-email?token=${tokenA}`,
    ttlHours: 24
  });
  assert.match(html, /Mazezha/);
  assert.match(html, /Confirm Email Address/);
  assert.match(html, /24 hours/);
});
