import { env } from '../config/env';

export interface WhatsAppSendResult {
  delivered: boolean;
  mode: 'live' | 'preview';
  externalId?: string;
  error?: string;
}

export function normalizeWhatsAppNumber(phone: string): string {
  return phone.replace(/[^\d+]/g, '').replace(/^\+/, '');
}

export async function sendWhatsAppMessage(
  toPhone: string,
  bodyText: string
): Promise<WhatsAppSendResult> {
  const normalized = normalizeWhatsAppNumber(toPhone);
  if (!normalized) {
    return { delivered: false, mode: 'preview', error: 'Invalid phone number' };
  }

  if (!env.whatsapp.enabled || !env.whatsapp.phoneNumberId || !env.whatsapp.accessToken) {
    return {
      delivered: true,
      mode: 'preview',
      externalId: `wa_preview_${Date.now()}`
    };
  }

  const endpoint = `https://graph.facebook.com/${env.whatsapp.apiVersion}/${env.whatsapp.phoneNumberId}/messages`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.whatsapp.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalized,
        type: 'text',
        text: {
          preview_url: false,
          body: bodyText
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        delivered: false,
        mode: 'live',
        error: `WhatsApp API ${response.status}: ${errorText}`
      };
    }

    const data = (await response.json()) as { messages?: Array<{ id?: string }> };
    return {
      delivered: true,
      mode: 'live',
      externalId: data.messages?.[0]?.id
    };
  } catch (err) {
    return {
      delivered: false,
      mode: 'live',
      error: err instanceof Error ? err.message : 'Unknown WhatsApp error'
    };
  }
}
