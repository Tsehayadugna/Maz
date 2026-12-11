import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import doctorRoutes from './routes/doctor';
import fileRoutes from './routes/files';
import hospitalRoutes from './routes/hospital';
import notificationRoutes from './routes/notifications';
import patientRoutes from './routes/patient';
import pharmacyRoutes from './routes/pharmacy';
import webhookRoutes from './routes/webhooks';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'mazezha-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/hospital', hospitalRoutes);
  app.use('/api/doctor', doctorRoutes);
  app.use('/api/pharmacy', pharmacyRoutes);
  app.use('/api/patient', patientRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/files', fileRoutes);
  app.use('/api/webhooks', webhookRoutes);

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err.message.includes('Only PDF, JPG, and PNG')) {
      res.status(400).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: err.message || 'Internal server error.' });
  });

  return app;
}
