import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { z } from 'zod';
import { AUTH_COOKIE_NAME, hashPassword, signToken, verifyPassword } from '../lib/auth';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { createRateLimiter } from '../middleware/rateLimit';
import { issueAndSendVerificationEmail, verifyEmailToken } from '../services/emailVerification';
import { uploadMiddleware } from '../services/storage';
import { sendWhatsAppMessage } from '../services/whatsapp';
import { env } from '../config/env';

const router = Router();

const registerLimiter = createRateLimiter({
  name: 'auth-register',
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  message: 'Too many registration attempts. Please try again later.'
});

const resendLimiter = createRateLimiter({
  name: 'auth-resend-verification',
  windowMs: 15 * 60 * 1000,
  maxRequests: 3,
  keyGenerator: req => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const email = String(req.body?.email || '').trim().toLowerCase();
    return `${ip}:${email}`;
  },
  message: 'Too many confirmation email requests. Please wait a few minutes before requesting another.'
});

const verifyLimiter = createRateLimiter({
  name: 'auth-verify-email',
  windowMs: 15 * 60 * 1000,
  maxRequests: 30
});

const publicRoles = new Set(['hospital', 'pharmacy', 'doctor', 'patient']);

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  organization: z.string().trim().min(2).max(160).optional(),
  contactName: z.string().trim().min(2).max(120).optional(),
  license: z.string().trim().min(3).max(80).optional(),
  specialty: z.string().trim().max(120).optional(),
  hospitalId: z.string().trim().optional(),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().min(7).max(30),
  address: z.string().trim().max(240).optional(),
  city: z.string().trim().max(100).optional(),
  password: z.string().min(8).max(128)
});

const loginSchema = z.object({
  login: z.string().trim().min(3),
  password: z.string().min(1)
});

const preferencesSchema = z.object({
  whatsappNumber: z.string().trim().max(30).optional().nullable(),
  whatsappOptIn: z.boolean().optional(),
  notifyPrescriptionUpdates: z.boolean().optional(),
  notifyAvailability: z.boolean().optional(),
  notifyPickupReminders: z.boolean().optional(),
  notifyAnnouncements: z.boolean().optional()
});

function setAuthCookie(res: any, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

router.post('/register/:role', registerLimiter, uploadMiddleware.single('document'), async (req, res) => {
  try {
    const rawRole = String(req.params.role || '').toLowerCase();
    if (!publicRoles.has(rawRole)) {
      res.status(403).json({
        error: 'Public registration is only available for hospital, pharmacy, doctor, and patient accounts.'
      });
      return;
    }

    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid registration data.', details: parsed.error.flatten() });
      return;
    }

    const data = parsed.data;
    const email = data.email ? data.email.toLowerCase() : null;
    const phone = data.phone;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [...(email ? [{ email }] : []), { phone }]
      }
    });

    if (existing) {
      res.status(409).json({ error: 'An account with that email or phone number already exists.' });
      return;
    }

    const roleMap: Record<string, UserRole> = {
      hospital: UserRole.HOSPITAL,
      pharmacy: UserRole.PHARMACY,
      doctor: UserRole.DOCTOR,
      patient: UserRole.PATIENT
    };
    const role = roleMap[rawRole];

    if (role !== UserRole.PATIENT) {
      if (!data.license || !data.address || !(data.organization || data.name)) {
        res.status(400).json({
          error: 'Organization/full name, license number, and address are required.'
        });
        return;
      }
      if (!email) {
        res.status(400).json({ error: 'Email address is required for this account type.' });
        return;
      }
    }

    const passwordHash = await hashPassword(data.password);
    const displayName =
      data.name || data.contactName || data.organization || 'Mazezha User';
    const city = data.city || data.address?.split(',').pop()?.trim() || 'Addis Ababa';

    // EMAIL_VERIFICATION_DISABLED: bypass email confirmation during registration
    // const requiresEmailVerification = Boolean(email);
    const requiresEmailVerification = false;

    const created = await prisma.$transaction(async tx => {
      const user = await tx.user.create({
        data: {
          role,
          name: displayName,
          email,
          phone,
          passwordHash,
          emailVerified: true, // EMAIL_VERIFICATION_DISABLED: !requiresEmailVerification
          accountStatus: role === UserRole.PATIENT ? 'ACTIVE' : 'PENDING',
          whatsappNumber: phone
        }
      });

      if (req.file) {
        await tx.uploadedDocument.create({
          data: {
            ownerUserId: user.id,
            category: 'VERIFICATION_DOC',
            originalName: req.file.originalname,
            storedName: req.file.filename,
            mimeType: req.file.mimetype,
            sizeBytes: req.file.size,
            storagePath: req.file.path
          }
        });
      }

      if (role === UserRole.HOSPITAL) {
        await tx.hospitalProfile.create({
          data: {
            userId: user.id,
            name: data.organization || displayName,
            licenseNumber: data.license!,
            address: data.address!,
            city,
            contactName: data.contactName || displayName,
            phone,
            email: email!,
            verificationStatus: 'PENDING'
          }
        });
      } else if (role === UserRole.PHARMACY) {
        await tx.pharmacyProfile.create({
          data: {
            userId: user.id,
            name: data.organization || displayName,
            licenseNumber: data.license!,
            address: data.address!,
            city,
            contactName: data.contactName || displayName,
            phone,
            email: email!,
            verificationStatus: 'PENDING'
          }
        });
      } else if (role === UserRole.DOCTOR) {
        await tx.doctorProfile.create({
          data: {
            userId: user.id,
            hospitalId: data.hospitalId || null,
            licenseNumber: data.license!,
            specialty: data.specialty || 'General Practice',
            verificationStatus: 'PENDING',
            isAuthorized: false
          }
        });
      } else {
        await tx.patientProfile.create({
          data: {
            userId: user.id,
            address: data.address || null,
            city
          }
        });
      }

      return user;
    });

    /* EMAIL_VERIFICATION_DISABLED: automatic verification email sending disabled
    if (requiresEmailVerification && created.email) {
      await issueAndSendVerificationEmail({
        id: created.id,
        name: created.name,
        email: created.email,
        role: created.role
      });

      res.status(201).json({
        user: {
          id: created.id,
          role: created.role,
          name: created.name,
          email: created.email,
          phone: created.phone,
          emailVerified: created.emailVerified,
          accountStatus: created.accountStatus
        },
        requiresEmailVerification: true
      });
      return;
    }
    */

    const token = signToken({ userId: created.id, role: created.role });
    setAuthCookie(res, token);

    res.status(201).json({
      user: {
        id: created.id,
        role: created.role,
        name: created.name,
        email: created.email,
        phone: created.phone,
        emailVerified: created.emailVerified,
        accountStatus: created.accountStatus
      },
      requiresEmailVerification: false,
      token
    });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      res.status(409).json({ error: 'Duplicate email, phone, or license number.' });
      return;
    }
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Login and password are required.' });
      return;
    }

    const loginInput = parsed.data.login.toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: loginInput }, { phone: parsed.data.login }]
      },
      include: {
        hospitalProfile: true,
        doctorProfile: { include: { hospital: true } },
        pharmacyProfile: true,
        patientProfile: true
      }
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid credentials. Check your email/phone and password.' });
      return;
    }

    if (user.role === 'ADMIN') {
      res.status(403).json({ error: 'Administrators must sign in via the dedicated administrator portal.' });
      return;
    }

    /* EMAIL_VERIFICATION_DISABLED: allow users to log in without confirming email
    if (user.email && !user.emailVerified) {
      res.status(403).json({
        error: 'Please confirm your email address before signing in.',
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email
      });
      return;
    }
    */

    if (user.accountStatus === 'SUSPENDED' || user.accountStatus === 'DEACTIVATED') {
      res.status(403).json({
        error: `Account is ${user.accountStatus.toLowerCase()}. Contact support.`
      });
      return;
    }

    const token = signToken({ userId: user.id, role: user.role });
    setAuthCookie(res, token);

    res.json({
      user: {
        id: user.id,
        role: user.role,
        name: user.name,
        email: user.email,
        phone: user.phone,
        accountStatus: user.accountStatus,
        hospitalProfile: user.hospitalProfile,
        doctorProfile: user.doctorProfile,
        pharmacyProfile: user.pharmacyProfile,
        patientProfile: user.patientProfile
      },
      token
    });
  } catch {
    res.status(500).json({ error: 'Sign in failed.' });
  }
});

router.post('/admin/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Administrator email/phone and password are required.' });
      return;
    }

    const loginInput = parsed.data.login.toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        role: 'ADMIN',
        OR: [{ email: loginInput }, { phone: parsed.data.login }]
      }
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    if (user.accountStatus !== 'ACTIVE') {
      res.status(403).json({ error: 'Administrator account is not active.' });
      return;
    }

    const token = signToken({ userId: user.id, role: user.role });
    setAuthCookie(res, token);

    res.json({
      user: {
        id: user.id,
        role: user.role,
        name: user.name,
        email: user.email,
        phone: user.phone,
        accountStatus: user.accountStatus
      },
      token
    });
  } catch {
    res.status(500).json({ error: 'Administrator sign in failed.' });
  }
});

/* EMAIL_VERIFICATION_DISABLED: verification & resend endpoints bypassed
router.get('/verify-email', verifyLimiter, async (req, res) => {
  const rawToken = String(req.query.token || '');
  const frontendBase = env.frontendUrl.replace(/\/$/, '');
  const outcome = await verifyEmailToken(rawToken);

  if (!outcome.ok) {
    res.redirect(302, `${frontendBase}/verify-email?status=error&reason=${encodeURIComponent(outcome.reason)}`);
    return;
  }

  res.redirect(
    302,
    `${frontendBase}/verify-email?status=success&role=${encodeURIComponent(outcome.user.role.toLowerCase())}&accountStatus=${encodeURIComponent(outcome.user.accountStatus)}`
  );
});

router.post('/resend-verification', resendLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !z.string().email().safeParse(email).success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, role: true, emailVerified: true }
  });

  if (user && user.email && !user.emailVerified) {
    await issueAndSendVerificationEmail({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  }

  res.json({
    ok: true,
    message: 'If an unverified account exists for that email, a confirmation link has been sent.'
  });
});
*/

router.get('/verify-email', (_req, res) => {
  const frontendBase = env.frontendUrl.replace(/\/$/, '');
  res.redirect(302, `${frontendBase}/signin`);
});

router.post('/resend-verification', (_req, res) => {
  res.status(410).json({ error: 'Email verification is currently disabled.' });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      role: true,
      name: true,
      email: true,
      phone: true,
      accountStatus: true,
      whatsappNumber: true,
      whatsappOptIn: true,
      notifyPrescriptionUpdates: true,
      notifyAvailability: true,
      notifyPickupReminders: true,
      notifyAnnouncements: true,
      hospitalProfile: true,
      doctorProfile: { include: { hospital: true } },
      pharmacyProfile: true,
      patientProfile: true
    }
  });

  res.json({ user });
});

router.patch('/preferences', requireAuth, async (req, res) => {
  const parsed = preferencesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid notification preferences.' });
    return;
  }

  const updated = await prisma.user.update({
    where: { id: req.user!.id },
    data: parsed.data,
    select: {
      whatsappNumber: true,
      whatsappOptIn: true,
      notifyPrescriptionUpdates: true,
      notifyAvailability: true,
      notifyPickupReminders: true,
      notifyAnnouncements: true
    }
  });

  res.json({ preferences: updated });
});

router.post('/whatsapp/test', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { whatsappNumber: true, phone: true, name: true }
  });

  const phone = String(req.body?.whatsappNumber || user?.whatsappNumber || user?.phone || '');
  const result = await sendWhatsAppMessage(
    phone,
    `Hello ${user?.name || ''}, your Mazezha Care WhatsApp notifications are configured.`
  );

  res.json({ result });
});

export default router;
