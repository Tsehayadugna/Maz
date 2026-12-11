import { Router } from 'express';
import { PrescriptionStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth';
import { notifyUser } from '../services/notifications';

const router = Router();

router.use(requireAuth, requireRole('PHARMACY'));

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  address: z.string().trim().min(3).max(240).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  contactName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(30).optional()
});

const inventorySchema = z.object({
  medicineName: z.string().trim().min(2).max(140),
  genericName: z.string().trim().max(140).optional(),
  dosageForm: z.string().trim().min(2).max(60).default('Tablets'),
  strength: z.string().trim().min(1).max(60),
  quantity: z.coerce.number().int().min(0).max(100000),
  price: z.coerce.number().min(0).max(1000000),
  currency: z.string().trim().min(2).max(10).default('ETB'),
  isAvailable: z.boolean().optional()
});

const respondShareSchema = z.object({
  status: z.enum(['PENDING', 'VERIFIED', 'AVAILABLE', 'UNAVAILABLE', 'COMPLETED']),
  pharmacyResponse: z.string().trim().max(500).optional()
});

router.get('/profile', async (req, res) => {
  const profile = await prisma.pharmacyProfile.findUnique({
    where: { userId: req.user!.id }
  });
  res.json({ profile });
});

router.patch('/profile', requireActiveAccount, async (req, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pharmacy profile data.' });
    return;
  }

  const profile = await prisma.pharmacyProfile.update({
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

router.get('/inventory', requireActiveAccount, async (req, res) => {
  const items = await prisma.medicineInventory.findMany({
    where: { pharmacyId: req.user!.pharmacyId },
    orderBy: { updatedAt: 'desc' }
  });
  res.json({ items });
});

router.post('/inventory', requireActiveAccount, async (req, res) => {
  const parsed = inventorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid medicine inventory data.', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const item = await prisma.medicineInventory.create({
    data: {
      pharmacyId: req.user!.pharmacyId!,
      medicineName: data.medicineName,
      genericName: data.genericName || null,
      dosageForm: data.dosageForm,
      strength: data.strength,
      quantity: data.quantity,
      price: data.price,
      currency: data.currency,
      isAvailable: data.isAvailable ?? data.quantity > 0
    }
  });

  res.status(201).json({ item });
});

router.patch('/inventory/:id', requireActiveAccount, async (req, res) => {
  const id = String(req.params.id);
  const parsed = inventorySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid medicine update data.' });
    return;
  }

  const existing = await prisma.medicineInventory.findFirst({
    where: { id, pharmacyId: req.user!.pharmacyId }
  });
  if (!existing) {
    res.status(404).json({ error: 'Medicine not found in your inventory.' });
    return;
  }

  const nextQty = parsed.data.quantity ?? existing.quantity;
  const item = await prisma.medicineInventory.update({
    where: { id },
    data: {
      ...parsed.data,
      isAvailable: parsed.data.isAvailable ?? nextQty > 0
    }
  });

  res.json({ item });
});

router.delete('/inventory/:id', requireActiveAccount, async (req, res) => {
  const id = String(req.params.id);
  const existing = await prisma.medicineInventory.findFirst({
    where: { id, pharmacyId: req.user!.pharmacyId }
  });
  if (!existing) {
    res.status(404).json({ error: 'Medicine not found.' });
    return;
  }
  await prisma.medicineInventory.delete({ where: { id } });
  res.json({ ok: true });
});

router.get('/requests', requireActiveAccount, async (req, res) => {
  const requests = await prisma.prescriptionShare.findMany({
    where: { pharmacyId: req.user!.pharmacyId },
    include: {
      patient: { include: { user: { select: { id: true, name: true, phone: true } } } },
      prescription: {
        include: {
          doctor: { include: { user: { select: { name: true } } } },
          hospital: { select: { name: true } },
          items: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({ requests });
});

router.patch('/requests/:shareId', requireActiveAccount, async (req, res) => {
  const shareId = String(req.params.shareId);
  const parsed = respondShareSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prescription status update.' });
    return;
  }

  const share = await prisma.prescriptionShare.findFirst({
    where: { id: shareId, pharmacyId: req.user!.pharmacyId },
    include: {
      patient: true,
      pharmacy: true,
      prescription: true
    }
  });

  if (!share) {
    res.status(404).json({ error: 'Shared prescription request not found.' });
    return;
  }

  const now = new Date();
  const nextStatus = parsed.data.status as PrescriptionStatus;

  const updated = await prisma.$transaction(async tx => {
    const updatedShare = await tx.prescriptionShare.update({
      where: { id: share.id },
      data: {
        status: nextStatus,
        pharmacyResponse: parsed.data.pharmacyResponse ?? share.pharmacyResponse,
        verifiedAt: nextStatus === 'VERIFIED' && !share.verifiedAt ? now : share.verifiedAt,
        respondedAt: now,
        completedAt: nextStatus === 'COMPLETED' ? now : share.completedAt
      },
      include: {
        patient: { include: { user: { select: { id: true, name: true, phone: true } } } },
        prescription: { include: { items: true } }
      }
    });

    await tx.prescription.update({
      where: { id: share.prescriptionId },
      data: { status: nextStatus }
    });

    return updatedShare;
  });

  await notifyUser({
    userId: share.patient.userId,
    title: `Prescription ${share.prescription.prescriptionCode}: ${nextStatus}`,
    message:
      parsed.data.pharmacyResponse ||
      `${share.pharmacy.name} updated your prescription status to ${nextStatus}.`,
    sendWhatsApp: true,
    metadata: {
      prescriptionId: share.prescriptionId,
      shareId: share.id,
      status: nextStatus
    }
  });

  res.json({ request: updated });
});

export default router;
