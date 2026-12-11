import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireActiveAccount, requireAuth, requireRole } from '../middleware/auth';
import { notifyUser } from '../services/notifications';

const router = Router();

router.use(requireAuth, requireRole('PATIENT'), requireActiveAccount);

const shareSchema = z.object({
  pharmacyId: z.string().trim().min(1)
});

router.get('/prescriptions', async (req, res) => {
  const prescriptions = await prisma.prescription.findMany({
    where: { patientId: req.user!.patientId },
    include: {
      doctor: { include: { user: { select: { name: true } } } },
      hospital: { select: { id: true, name: true, city: true } },
      items: true,
      shares: {
        include: {
          pharmacy: { select: { id: true, name: true, city: true, address: true, phone: true } }
        },
        orderBy: { updatedAt: 'desc' }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({ prescriptions });
});

router.get('/pharmacies', async (req, res) => {
  const city = String(req.query.city || req.query.location || '').trim();
  const medicine = String(req.query.medicine || '').trim();

  const pharmacies = await prisma.pharmacyProfile.findMany({
    where: {
      verificationStatus: 'VERIFIED',
      user: { accountStatus: 'ACTIVE' },
      ...(city
        ? {
            OR: [
              { city: { contains: city, mode: 'insensitive' } },
              { address: { contains: city, mode: 'insensitive' } },
              { name: { contains: city, mode: 'insensitive' } }
            ]
          }
        : {}),
      ...(medicine
        ? {
            inventory: {
              some: {
                isAvailable: true,
                quantity: { gt: 0 },
                OR: [
                  { medicineName: { contains: medicine, mode: 'insensitive' } },
                  { genericName: { contains: medicine, mode: 'insensitive' } }
                ]
              }
            }
          }
        : {})
    },
    include: {
      inventory: {
        where: {
          isAvailable: true,
          quantity: { gt: 0 },
          ...(medicine
            ? {
                OR: [
                  { medicineName: { contains: medicine, mode: 'insensitive' } },
                  { genericName: { contains: medicine, mode: 'insensitive' } }
                ]
              }
            : {})
        },
        take: 10
      }
    },
    orderBy: { name: 'asc' }
  });

  res.json({ pharmacies });
});

router.get('/medicines', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const city = String(req.query.city || req.query.location || '').trim();

  const medicines = await prisma.medicineInventory.findMany({
    where: {
      isAvailable: true,
      quantity: { gt: 0 },
      pharmacy: {
        verificationStatus: 'VERIFIED',
        user: { accountStatus: 'ACTIVE' },
        ...(city
          ? {
              OR: [
                { city: { contains: city, mode: 'insensitive' } },
                { address: { contains: city, mode: 'insensitive' } }
              ]
            }
          : {})
      },
      ...(q
        ? {
            OR: [
              { medicineName: { contains: q, mode: 'insensitive' } },
              { genericName: { contains: q, mode: 'insensitive' } }
            ]
          }
        : {})
    },
    include: {
      pharmacy: {
        select: { id: true, name: true, city: true, address: true, phone: true }
      }
    },
    take: 60,
    orderBy: { price: 'asc' }
  });

  res.json({ medicines });
});

router.post('/prescriptions/:prescriptionId/share', async (req, res) => {
  const prescriptionId = String(req.params.prescriptionId);
  const parsed = shareSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'A valid pharmacyId is required.' });
    return;
  }

  const prescription = await prisma.prescription.findFirst({
    where: { id: prescriptionId, patientId: req.user!.patientId },
    include: { items: true }
  });
  if (!prescription) {
    res.status(404).json({ error: 'Prescription not found.' });
    return;
  }

  const pharmacy = await prisma.pharmacyProfile.findFirst({
    where: {
      id: parsed.data.pharmacyId,
      verificationStatus: 'VERIFIED',
      user: { accountStatus: 'ACTIVE' }
    }
  });
  if (!pharmacy) {
    res.status(404).json({ error: 'Verified pharmacy not found.' });
    return;
  }

  const share = await prisma.prescriptionShare.upsert({
    where: {
      prescriptionId_pharmacyId: {
        prescriptionId: prescription.id,
        pharmacyId: pharmacy.id
      }
    },
    create: {
      prescriptionId: prescription.id,
      patientId: req.user!.patientId!,
      pharmacyId: pharmacy.id,
      status: 'PENDING'
    },
    update: {
      status: 'PENDING'
    },
    include: {
      pharmacy: { select: { id: true, name: true, city: true, address: true, phone: true } }
    }
  });

  await notifyUser({
    userId: pharmacy.userId,
    title: `New prescription request ${prescription.prescriptionCode}`,
    message: `${req.user!.name} shared prescription ${prescription.prescriptionCode} (${prescription.items.length} item(s)) for verification and stock confirmation.`,
    sendWhatsApp: true,
    metadata: { prescriptionId: prescription.id, shareId: share.id }
  });

  res.status(201).json({ share });
});

router.get('/requests', async (req, res) => {
  const requests = await prisma.prescriptionShare.findMany({
    where: { patientId: req.user!.patientId },
    include: {
      pharmacy: { select: { id: true, name: true, city: true, address: true, phone: true } },
      prescription: {
        include: {
          doctor: { include: { user: { select: { name: true } } } },
          items: true
        }
      }
    },
    orderBy: { updatedAt: 'desc' }
  });

  res.json({ requests });
});

export default router;
