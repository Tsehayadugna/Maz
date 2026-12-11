import { Router } from 'express';
import { z } from 'zod';
import { hashPassword } from '../lib/auth';
import { prisma } from '../lib/prisma';
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth';
import { notifyUser } from '../services/notifications';

const router = Router();

router.use(requireAuth, requireRole('HOSPITAL'));

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  address: z.string().trim().min(3).max(240).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  contactName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(30).optional()
});

const registerDoctorSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().min(7).max(30),
  licenseNumber: z.string().trim().min(3).max(80),
  specialty: z.string().trim().min(2).max(120).default('General Practice'),
  password: z.string().min(8).max(128).optional(),
  authorizeImmediately: z.boolean().optional()
});

const createPatientSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().optional().or(z.literal('')),
  city: z.string().trim().max(100).optional(),
  address: z.string().trim().max(240).optional(),
  password: z.string().min(8).max(128).optional()
});

router.get('/profile', async (req, res) => {
  const profile = await prisma.hospitalProfile.findUnique({
    where: { userId: req.user!.id }
  });
  res.json({ profile });
});

router.patch('/profile', requireActiveAccount, async (req, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid hospital profile data.' });
    return;
  }

  const profile = await prisma.hospitalProfile.update({
    where: { userId: req.user!.id },
    data: parsed.data
  });

  if (parsed.data.name) {
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { name: parsed.data.name }
    });
  }

  res.json({ profile });
});

router.get('/doctors', requireActiveAccount, async (req, res) => {
  const doctors = await prisma.doctorProfile.findMany({
    where: { hospitalId: req.user!.hospitalId },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({ doctors });
});

router.post('/doctors', requireActiveAccount, async (req, res) => {
  const parsed = registerDoctorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid doctor details.', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const email = data.email.toLowerCase();
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { phone: data.phone }] }
  });
  if (existing) {
    res.status(409).json({ error: 'A user with that email or phone already exists.' });
    return;
  }

  const passwordHash = await hashPassword(data.password || 'DoctorPass123!');
  const authorize = Boolean(data.authorizeImmediately);

  const doctor = await prisma.$transaction(async tx => {
    const user = await tx.user.create({
      data: {
        role: 'DOCTOR',
        name: data.name,
        email,
        phone: data.phone,
        passwordHash,
        accountStatus: authorize ? 'ACTIVE' : 'PENDING',
        whatsappNumber: data.phone
      }
    });

    return tx.doctorProfile.create({
      data: {
        userId: user.id,
        hospitalId: req.user!.hospitalId!,
        licenseNumber: data.licenseNumber,
        specialty: data.specialty,
        verificationStatus: authorize ? 'VERIFIED' : 'PENDING',
        isAuthorized: authorize,
        verifiedAt: authorize ? new Date() : null
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } }
      }
    });
  });

  await notifyUser({
    userId: doctor.user.id,
    title: 'Hospital affiliation created',
    message: authorize
      ? 'Your doctor account has been affiliated and authorized to issue prescriptions.'
      : 'Your doctor account has been registered and is awaiting authorization.'
  });

  res.status(201).json({ doctor });
});

router.patch('/doctors/:doctorId/authorize', requireActiveAccount, async (req, res) => {
  const doctorId = String(req.params.doctorId);
  const authorized = Boolean(req.body?.isAuthorized);

  const doctor = await prisma.doctorProfile.findFirst({
    where: { id: doctorId, hospitalId: req.user!.hospitalId }
  });
  if (!doctor) {
    res.status(404).json({ error: 'Doctor not found in your hospital.' });
    return;
  }

  const updated = await prisma.$transaction(async tx => {
    await tx.user.update({
      where: { id: doctor.userId },
      data: { accountStatus: authorized ? 'ACTIVE' : 'PENDING' }
    });

    return tx.doctorProfile.update({
      where: { id: doctor.id },
      data: {
        isAuthorized: authorized,
        verificationStatus: authorized ? 'VERIFIED' : 'PENDING',
        verifiedAt: authorized ? new Date() : null
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } }
      }
    });
  });

  await notifyUser({
    userId: doctor.userId,
    title: authorized ? 'Prescription authority granted' : 'Prescription authority paused',
    message: authorized
      ? 'Your hospital has authorized you to create and issue digital prescriptions.'
      : 'Your prescription issuing authority has been paused by your hospital.',
    sendWhatsApp: true
  });

  res.json({ doctor: updated });
});

router.get('/patients', requireActiveAccount, async (req, res) => {
  const patients = await prisma.patientProfile.findMany({
    where: {
      OR: [
        { hospitalId: req.user!.hospitalId },
        { prescriptions: { some: { hospitalId: req.user!.hospitalId } } }
      ]
    },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({ patients });
});

router.post('/patients', requireActiveAccount, async (req, res) => {
  const parsed = createPatientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid patient details.' });
    return;
  }

  const data = parsed.data;
  const email = data.email ? data.email.toLowerCase() : null;
  const existing = await prisma.user.findFirst({
    where: {
      OR: [...(email ? [{ email }] : []), { phone: data.phone }]
    }
  });

  if (existing) {
    res.status(409).json({ error: 'A patient with that email or phone already exists.' });
    return;
  }

  const passwordHash = await hashPassword(data.password || 'PatientPass123!');
  const patient = await prisma.$transaction(async tx => {
    const user = await tx.user.create({
      data: {
        role: 'PATIENT',
        name: data.name,
        email,
        phone: data.phone,
        passwordHash,
        accountStatus: 'ACTIVE',
        whatsappNumber: data.phone
      }
    });

    return tx.patientProfile.create({
      data: {
        userId: user.id,
        hospitalId: req.user!.hospitalId!,
        city: data.city || 'Addis Ababa',
        address: data.address || null
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } }
      }
    });
  });

  res.status(201).json({ patient });
});

router.get('/prescriptions', requireActiveAccount, async (req, res) => {
  const prescriptions = await prisma.prescription.findMany({
    where: {
      OR: [
        { hospitalId: req.user!.hospitalId },
        { doctor: { hospitalId: req.user!.hospitalId } }
      ]
    },
    include: {
      doctor: { include: { user: { select: { name: true, email: true } } } },
      patient: { include: { user: { select: { name: true, phone: true } } } },
      items: true,
      shares: {
        include: {
          pharmacy: { select: { id: true, name: true, city: true } }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({ prescriptions });
});

router.get('/pharmacies', requireActiveAccount, async (_req, res) => {
  const pharmacies = await prisma.pharmacyProfile.findMany({
    where: { verificationStatus: 'VERIFIED', user: { accountStatus: 'ACTIVE' } },
    select: {
      id: true,
      name: true,
      city: true,
      address: true,
      phone: true,
      verificationStatus: true
    },
    orderBy: { name: 'asc' }
  });
  res.json({ pharmacies });
});

export default router;
