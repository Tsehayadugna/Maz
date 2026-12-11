import { Router } from 'express';
import { env } from '../config/env';

const router = Router();

router.get('/whatsapp', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === env.whatsapp.webhookVerifyToken) {
    res.status(200).send(String(challenge || ''));
    return;
  }

  res.status(403).json({ error: 'Webhook verification failed.' });
});

router.post('/whatsapp', (req, res) => {
  // Acknowledge Meta WhatsApp Business API delivery/read webhooks
  res.status(200).json({ received: true, timestamp: new Date().toISOString() });
});

export default router;
