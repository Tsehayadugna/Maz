import { NotificationChannel, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { sendWhatsAppMessage } from './whatsapp';

export async function notifyUser(params: {
  userId: string;
  title: string;
  message: string;
  sendWhatsApp?: boolean;
  metadata?: Prisma.InputJsonValue;
}): Promise<void> {
  await prisma.notification.create({
    data: {
      userId: params.userId,
      channel: NotificationChannel.IN_APP,
      title: params.title,
      message: params.message,
      status: 'SENT',
      metadata: params.metadata
    }
  });

  if (!params.sendWhatsApp) return;

  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: {
      whatsappOptIn: true,
      whatsappNumber: true,
      phone: true
    }
  });

  if (!user || !user.whatsappOptIn) return;

  const targetPhone = user.whatsappNumber || user.phone;
  const waResult = await sendWhatsAppMessage(
    targetPhone,
    `Mazezha Care: ${params.title}\n${params.message}`
  );

  await prisma.notification.create({
    data: {
      userId: params.userId,
      channel: NotificationChannel.WHATSAPP,
      title: params.title,
      message: params.message,
      status: waResult.delivered ? 'SENT' : 'FAILED',
      externalId: waResult.externalId,
      metadata: {
        mode: waResult.mode,
        error: waResult.error ?? null
      }
    }
  });
}
