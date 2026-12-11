import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth';
import { notifyUser } from '../services/notifications';

const router = Router();

router.use(requireAuth, requireRole('DOCTOR'));

const prescriptionItemSchema = z.object({
  medicineName: z.string().trim().min(2).max(140),
  strength: z.string().trim().min(1).max(60),
  dosageInstructions: z.string().trim().min(2).max(240),
  durationDays: z.coerce.number().int().min(1).max(365).default(7),
  quantity: z.coerce.number().int().min(1).max(500).default(1)
});

const createPrescriptionSchema = z.object({
  patientId: z.string().trim().min(1),
  diagnosis: z.string().trim().max(240).optional(),
  notes: z.string().trim().max(500).optional(),
  attachmentId: z.string().trim().optional(),
  items: z.array(prescriptionItemSchema).min(1)
});

const updatePrescriptionSchema = z.object({
  diagnosis: z.string().trim().max(240).optional(),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(['PENDING', 'VERIFIED', 'AVAILABLE', 'UNAVAILABLE', 'COMPLETED']).optional()
});

router.get('/profile', async (req, res) => {
  const profile = await prisma.doctorProfile.findUnique({
    where: { userId: req.user!.id },
    include: { hospital: true }
  });
  res.json({ profile });
});

router.get('/patients', requireActiveAccount, async (req, res) => {
  const query = String(req.query.q || '').trim();
  const patients = await prisma.patientProfile.findMany({
    where: query
      ? {
          user: {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { phone: { contains: query, mode: 'insensitive' } }
            ]
          }
        }
      : undefined,
    include: {
      user: { select: { id: true, name: true, phone: true, email: true } }
    },
    take: 50,
    orderBy: { createdAt: 'desc' }
  });

  res.json({ patients });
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

router.get('/prescriptions', requireActiveAccount, async (req, res) => {
  const prescriptions = await prisma.prescription.findMany({
    where: { doctorId: req.user!.doctorId },
    include: {
      patient: { include: { user: { select: { id: true, name: true, phone: true } } } },
      hospital: { select: { id: true, name: true } },
      items: true,
      shares: {
        include: {
          pharmacy: { select: { id: true, name: true, city: true, phone: true } }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({ prescriptions });
});

router.post('/prescriptions', requireActiveAccount, async (req, res) => {
  const doctor = await prisma.doctorProfile.findUnique({
    where: { userId: req.user!.id }
  });

  if (!doctor || doctor.verificationStatus !== 'VERIFIED' || !doctor.isAuthorized) {
    res.status(403).json({
      error: 'Only verified, authorized doctors can create and issue digital prescriptions.'
    });
    return;
  }

  const parsed = createPrescriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prescription data.', details: parsed.error.flatten() });
    return;
  }

  const patient = await prisma.patientProfile.findUnique({
    where: { id: parsed.data.patientId },
    include: { user: { select: { id: true, name: true } } }
  });
  if (!patient) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }

  const code = `RX-${crypto.randomInt(1000, 9999)}-${Date.now().toString().slice(-3)}`;

  const prescription = await prisma.prescription.create({
    data: {
      prescriptionCode: code,
      doctorId: doctor.id,
      hospitalId: doctor.hospitalId,
      patientId: patient.id,
      diagnosis: parsed.data.diagnosis || null,
      notes: parsed.data.notes || null,
      attachmentId: parsed.data.attachmentId || null,
      status: 'PENDING',
      items: {
        create: parsed.data.items
      }
    },
    include: {
      patient: { include: { user: { select: { id: true, name: true, phone: true } } } },
      items: true
    }
  });

  await notifyUser({
    userId: patient.userId,
    title: `New prescription ${code}`,
    message: `Dr. ${req.user!.name} issued digital prescription ${code}. You can now search pharmacies and share it.`,
    sendWhatsApp: true,
    metadata: { prescriptionId: prescription.id, prescriptionCode: code }
  });

  res.status(201).json({ prescription });
});

router.patch('/prescriptions/:id', requireActiveAccount, async (req, res) => {
  const id = String(req.params.id);
  const parsed = updatePrescriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prescription update.' });
    return;
  }

  const existing = await prisma.prescription.findFirst({
    where: { id, doctorId: req.user!.doctorId }
  });
  if (!existing) {
    res.status(404).json({ error: 'Prescription not found.' });
    return;
  }

  const prescription = await prisma.prescription.update({
    where: { id },
    data: parsed.data,
    include: { items: true }
  });

  res.json({ prescription });
});

export default router;
