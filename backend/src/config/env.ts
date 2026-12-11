import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-mazezha-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR || './uploads'),
  maxFileSizeBytes: Number(process.env.MAX_FILE_SIZE_MB || 10) * 1024 * 1024,
  admin: {
    name: process.env.ADMIN_NAME || 'Mazezha Administrator',
    email: (process.env.ADMIN_EMAIL || 'admin@mazezha.local').toLowerCase(),
    phone: process.env.ADMIN_PHONE || '+251911000105',
    password: process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!'
  },
  whatsapp: {
    enabled: process.env.WHATSAPP_ENABLED === 'true',
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || 'mazezha-whatsapp-verify'
  },
  email: {
    provider: process.env.EMAIL_PROVIDER || 'resend',
    resendApiKey: process.env.RESEND_API_KEY || '',
    fromAddress: process.env.EMAIL_FROM || 'Mazezha <noreply@mazezha.org>',
    appBaseUrl: process.env.APP_BASE_URL || process.env.FRONTEND_URL || 'http://localhost:3000',
    verificationTokenTtlHours: Number(process.env.EMAIL_VERIFICATION_TTL_HOURS || 24)
  }
};
