import crypto from 'crypto';
import { AccountStatus, UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { buildConfirmationEmailHtml, EmailSendResult, sendEmail } from './email';

export function generateRawVerificationToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashVerificationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function formatRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    HOSPITAL: 'Hospital',
    DOCTOR: 'Doctor',
    PHARMACY: 'Pharmacy',
    PATIENT: 'Patient',
    ADMIN: 'Administrator'
  };
  return labels[role] || 'User';
}

export async function issueAndSendVerificationEmail(user: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}): Promise<{ emailResult: EmailSendResult; expiresAt: Date }> {
  const rawToken = generateRawVerificationToken();
  const tokenHash = hashVerificationToken(rawToken);
  const ttlHours = env.email.verificationTokenTtlHours;
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

  await prisma.$transaction(async tx => {
    // Invalidate any previously issued unused tokens for this user
    await tx.emailVerificationToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() }
    });

    await tx.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt
      }
    });
  });

  const baseUrl = env.email.appBaseUrl.replace(/\/$/, '');
  const confirmationUrl = `${baseUrl}/api/auth/verify-email?token=${encodeURIComponent(rawToken)}`;

  const html = buildConfirmationEmailHtml({
    recipientName: user.name,
    roleLabel: formatRoleLabel(user.role),
    confirmationUrl,
    ttlHours
  });

  const emailResult = await sendEmail({
    to: user.email,
    subject: 'Confirm your Mazezha email address',
    html,
    text: `Welcome to Mazezha, ${user.name}! Confirm your email address to activate your account: ${confirmationUrl} (expires in ${ttlHours} hours).`
  });

  return { emailResult, expiresAt };
}

export type VerifyEmailOutcome =
  | {
      ok: true;
      user: { id: string; role: UserRole; accountStatus: AccountStatus; email: string | null };
    }
  | {
      ok: false;
      reason: 'missing' | 'invalid' | 'used' | 'expired' | 'mismatch';
    };

export async function verifyEmailToken(rawToken: string): Promise<VerifyEmailOutcome> {
  if (!rawToken || rawToken.trim().length < 16) {
    return { ok: false, reason: 'missing' };
  }

  const tokenHash = hashVerificationToken(rawToken.trim());
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          hospitalProfile: { select: { verificationStatus: true } },
          pharmacyProfile: { select: { verificationStatus: true } },
          doctorProfile: { select: { verificationStatus: true, isAuthorized: true } }
        }
      }
    }
  });

  if (!record) {
    return { ok: false, reason: 'invalid' };
  }
  if (record.usedAt) {
    return { ok: false, reason: 'used' };
  }
  if (record.expiresAt.getTime() <= Date.now()) {
    return { ok: false, reason: 'expired' };
  }
  if (!record.user.email) {
    return { ok: false, reason: 'mismatch' };
  }

  const user = record.user;
  const now = new Date();

  let nextStatus: AccountStatus = user.accountStatus;
  if (user.accountStatus === 'PENDING') {
    if (user.role === 'PATIENT') {
      nextStatus = 'ACTIVE';
    } else if (
      (user.role === 'HOSPITAL' && user.hospitalProfile?.verificationStatus === 'VERIFIED') ||
      (user.role === 'PHARMACY' && user.pharmacyProfile?.verificationStatus === 'VERIFIED') ||
      (user.role === 'DOCTOR' &&
        user.doctorProfile?.verificationStatus === 'VERIFIED' &&
        user.doctorProfile?.isAuthorized)
    ) {
      nextStatus = 'ACTIVE';
    }
  }

  const updatedUser = await prisma.$transaction(async tx => {
    await tx.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: now }
    });

    return tx.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerifiedAt: now,
        accountStatus: nextStatus
      },
      select: {
        id: true,
        role: true,
        accountStatus: true,
        email: true
      }
    });
  });

  return { ok: true, user: updatedUser };
}
