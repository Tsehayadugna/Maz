import { Router } from 'express';
import fs from 'fs';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { uploadMiddleware } from '../services/storage';

const router = Router();

router.post('/upload', requireAuth, uploadMiddleware.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded.' });
    return;
  }

  const category =
    req.body?.category === 'PRESCRIPTION_FILE' ? 'PRESCRIPTION_FILE' : 'VERIFICATION_DOC';

  const doc = await prisma.uploadedDocument.create({
    data: {
      ownerUserId: req.user!.id,
      category,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      storagePath: req.file.path
    }
  });

  res.status(201).json({
    document: {
      id: doc.id,
      originalName: doc.originalName,
      mimeType: doc.mimeType,
      sizeBytes: doc.sizeBytes,
      category: doc.category
    }
  });
});

router.get('/:id', requireAuth, async (req, res) => {
  const id = String(req.params.id);
  const doc = await prisma.uploadedDocument.findUnique({
    where: { id },
    include: {
      prescriptions: {
        include: {
          patient: true,
          doctor: true,
          shares: true
        }
      }
    }
  });

  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }

  const user = req.user!;
  const isOwner = doc.ownerUserId === user.id;
  const isAdmin = user.role === 'ADMIN';
  const isRelatedToPrescription = doc.prescriptions.some(
    p =>
      (user.patientId && p.patientId === user.patientId) ||
      (user.doctorId && p.doctorId === user.doctorId) ||
      (user.hospitalId && p.hospitalId === user.hospitalId) ||
      (user.pharmacyId && p.shares.some(s => s.pharmacyId === user.pharmacyId))
  );

  if (!isOwner && !isAdmin && !isRelatedToPrescription) {
    res.status(403).json({ error: 'You are not authorized to access this document.' });
    return;
  }

  if (!fs.existsSync(doc.storagePath)) {
    res.status(404).json({ error: 'File no longer exists on storage.' });
    return;
  }

  res.setHeader('Content-Type', doc.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${doc.originalName}"`);
  fs.createReadStream(doc.storagePath).pipe(res);
});

export default router;
