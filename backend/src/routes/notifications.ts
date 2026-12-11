import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 50
  });
  res.json({ notifications });
});

router.patch('/:id/read', async (req, res) => {
  const id = String(req.params.id);
  const existing = await prisma.notification.findFirst({
    where: { id, userId: req.user!.id }
  });
  if (!existing) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }

  const notification = await prisma.notification.update({
    where: { id },
    data: { status: 'READ' }
  });

  res.json({ notification });
});

export default router;
