import { Router } from 'express';
import { AccountStatus, VerificationStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';
import { notifyUser } from '../services/notifications';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

const verifySchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']),
  authorizeDoctor: z.boolean().optional()
});

const statusSchema = z.object({
  accountStatus: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED'])
});

router.get('/stats', async (_req, res) => {
  const [
    hospitalsCount,
    pharmaciesCount,
    doctorsCount,
    patientsCount,
    prescriptionsCount,
    pendingHospitals,
    pendingPharmacies,
    pendingDoctors,
    sharesByStatus
  ] = await Promise.all([
    prisma.hospitalProfile.count(),
    prisma.pharmacyProfile.count(),
    prisma.doctorProfile.count(),
    prisma.patientProfile.count(),
    prisma.prescription.count(),
    prisma.hospitalProfile.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.pharmacyProfile.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.doctorProfile.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.prescriptionShare.groupBy({
      by: ['status'],
      _count: { _all: true }
    })
  ]);

  res.json({
    stats: {
      hospitalsCount,
      pharmaciesCount,
      doctorsCount,
      patientsCount,
      prescriptionsCount,
      pendingVerifications: pendingHospitals + pendingPharmacies + pendingDoctors,
      sharesByStatus: sharesByStatus.map(row => ({
        status: row.status,
        count: row._count._all
      }))
    }
  });
});

router.get('/registrations', async (_req, res) => {
  const [hospitals, pharmacies, doctors] = await Promise.all([
    prisma.hospitalProfile.findMany({
      where: { verificationStatus: 'PENDING' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            accountStatus: true,
            uploadedDocuments: { select: { id: true, originalName: true, category: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.pharmacyProfile.findMany({
      where: { verificationStatus: 'PENDING' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            accountStatus: true,
            uploadedDocuments: { select: { id: true, originalName: true, category: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.doctorProfile.findMany({
      where: { verificationStatus: 'PENDING' },
      include: {
        hospital: { select: { id: true, name: true } },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            accountStatus: true,
            uploadedDocuments: { select: { id: true, originalName: true, category: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
  ]);

  res.json({ hospitals, pharmacies, doctors });
});

router.patch('/verify/:role/:profileId', async (req, res) => {
  const role = String(req.params.role || '').toLowerCase();
  const profileId = String(req.params.profileId);
  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid verification decision.' });
    return;
  }

  const decision = parsed.data.decision as VerificationStatus;
  const nextAccountStatus: AccountStatus = decision === 'VERIFIED' ? 'ACTIVE' : 'DEACTIVATED';
  const now = decision === 'VERIFIED' ? new Date() : null;

  if (role === 'hospital') {
    const profile = await prisma.hospitalProfile.update({
      where: { id: profileId },
      data: { verificationStatus: decision, verifiedAt: now }
    });
    await prisma.user.update({
      where: { id: profile.userId },
      data: { accountStatus: nextAccountStatus }
    });
    await notifyUser({
      userId: profile.userId,
      title: `Hospital account ${decision.toLowerCase()}`,
      message:
        decision === 'VERIFIED'
          ? 'Your hospital account has been verified and activated on Mazezha.'
          : 'Your hospital registration was not approved. Please contact support.',
      sendWhatsApp: true
    });
    res.json({ profile });
    return;
  }

  if (role === 'pharmacy') {
    const profile = await prisma.pharmacyProfile.update({
      where: { id: profileId },
      data: { verificationStatus: decision, verifiedAt: now }
    });
    await prisma.user.update({
      where: { id: profile.userId },
      data: { accountStatus: nextAccountStatus }
    });
    await notifyUser({
      userId: profile.userId,
      title: `Pharmacy account ${decision.toLowerCase()}`,
      message:
        decision === 'VERIFIED'
          ? 'Your pharmacy account has been verified and activated on Mazezha.'
          : 'Your pharmacy registration was not approved. Please contact support.',
      sendWhatsApp: true
    });
    res.json({ profile });
    return;
  }

  if (role === 'doctor') {
    const authorize = decision === 'VERIFIED' ? parsed.data.authorizeDoctor ?? true : false;
    const profile = await prisma.doctorProfile.update({
      where: { id: profileId },
      data: {
        verificationStatus: decision,
        isAuthorized: authorize,
        verifiedAt: now
      }
    });
    await prisma.user.update({
      where: { id: profile.userId },
      data: { accountStatus: nextAccountStatus }
    });
    await notifyUser({
      userId: profile.userId,
      title: `Doctor account ${decision.toLowerCase()}`,
      message:
        decision === 'VERIFIED'
          ? 'Your doctor account has been verified and authorized to issue prescriptions.'
          : 'Your doctor registration was not approved. Please contact support.',
      sendWhatsApp: true
    });
    res.json({ profile });
    return;
  }

  res.status(400).json({ error: 'Role must be hospital, pharmacy, or doctor.' });
});

router.get('/hospitals', async (_req, res) => {
  const hospitals = await prisma.hospitalProfile.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } },
      _count: { select: { doctors: true, prescriptions: true } }
    },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ hospitals });
});

router.get('/pharmacies', async (_req, res) => {
  const pharmacies = await prisma.pharmacyProfile.findMany({
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, accountStatus: true } },
      _count: { select: { inventory: true, sharedRequests: true } }
    },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ pharmacies });
});

router.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      role: true,
      name: true,
      email: true,
      phone: true,
      accountStatus: true,
      createdAt: true,
      hospitalProfile: { select: { id: true, name: true, verificationStatus: true } },
      doctorProfile: { select: { id: true, licenseNumber: true, isAuthorized: true, verificationStatus: true } },
      pharmacyProfile: { select: { id: true, name: true, verificationStatus: true } }
    },
    orderBy: { createdAt: 'desc' }
  });
  res.json({ users });
});

router.patch('/users/:userId/status', async (req, res) => {
  const userId = String(req.params.userId);
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid account status.' });
    return;
  }

  if (userId === req.user!.id && parsed.data.accountStatus !== 'ACTIVE') {
    res.status(400).json({ error: 'You cannot suspend or deactivate your own administrator account.' });
    return;
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { accountStatus: parsed.data.accountStatus },
    select: { id: true, role: true, name: true, email: true, accountStatus: true }
  });

  res.json({ user });
});

router.get('/prescriptions', async (_req, res) => {
  const prescriptions = await prisma.prescription.findMany({
    include: {
      doctor: { include: { user: { select: { name: true } } } },
      hospital: { select: { name: true } },
      patient: { include: { user: { select: { name: true, phone: true } } } },
      items: true,
      shares: {
        include: {
          pharmacy: { select: { name: true, city: true } }
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 100
  });
  res.json({ prescriptions });
});

export default router;
