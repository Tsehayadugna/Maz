import { env } from '../config/env';

export interface EmailSendResult {
  sent: boolean;
  mode: 'live' | 'preview';
  messageId?: string;
  error?: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[ch] || ch);
}

export function buildConfirmationEmailHtml(params: {
  recipientName: string;
  roleLabel: string;
  confirmationUrl: string;
  ttlHours: number;
}): string {
  const safeName = escapeHtml(params.recipientName);
  const safeRole = escapeHtml(params.roleLabel);
  const safeUrl = escapeHtml(params.confirmationUrl);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirm your Mazezha email address</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f8fd;font-family:'Plus Jakarta Sans',Figtree,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#11151f;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f5f8fd;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border:1px solid #e2e7f0;border-radius:18px;overflow:hidden;box-shadow:0 12px 32px -12px rgba(20,40,90,0.14);">
          <tr>
            <td style="padding:28px 32px;background-color:#0e1424;color:#ffffff;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="width:36px;height:36px;border-radius:9px;background-color:#1d5bf0;color:#ffffff;text-align:center;vertical-align:middle;font-size:18px;font-weight:800;">
                    &#10010;
                  </td>
                  <td style="padding-left:10px;font-size:21px;font-weight:800;letter-spacing:-0.03em;color:#ffffff;">
                    Mazezha<span style="color:#6ea0ff;">.</span>
                  </td>
                </tr>
              </table>
              <p style="margin:14px 0 0;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:#9fc3ff;font-weight:600;">
                Healthcare Pharmacy Network
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:24px;line-height:1.2;font-weight:800;color:#11151f;">
                Welcome to Mazezha, ${safeName}
              </h1>
              <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#4b5468;">
                Thank you for registering your <strong>${safeRole}</strong> account on Mazezha. To protect your account and activate access, please confirm your email address using the button below.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0;">
                <tr>
                  <td style="border-radius:10px;background-color:#1d5bf0;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 26px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">
                      Confirm Email Address
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#4b5468;">
                You must confirm your email address before signing in and activating your account. This confirmation link expires in <strong>${params.ttlHours} hours</strong> and can only be used once.
              </p>
              <div style="margin:22px 0 0;padding:14px 16px;background-color:#f5f8fd;border:1px solid #e2e7f0;border-radius:10px;">
                <p style="margin:0 0 6px;font-size:12px;font-weight:600;color:#4b5468;">
                  Button not working? Copy and paste this link into your browser:
                </p>
                <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;color:#1d5bf0;">
                  <a href="${safeUrl}" style="color:#1d5bf0;text-decoration:underline;">${safeUrl}</a>
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#f5f8fd;border-top:1px solid #e2e7f0;font-size:12px;color:#8790a3;">
              If you did not create a Mazezha account, you can safely ignore this email.<br>
              &copy; 2026 Mazezha Healthcare Network &middot; Addis Ababa, Ethiopia
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<EmailSendResult> {
  if (!env.email.resendApiKey) {
    if (env.nodeEnv !== 'test') {
      console.log(`[Mazezha Email Preview] To: ${params.to} | Subject: ${params.subject}`);
    }
    return {
      sent: true,
      mode: 'preview',
      messageId: `email_preview_${Date.now()}`
    };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.email.resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: env.email.fromAddress,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        sent: false,
        mode: 'live',
        error: `Resend API ${response.status}: ${errorText}`
      };
    }

    const data = (await response.json()) as { id?: string };
    return {
      sent: true,
      mode: 'live',
      messageId: data.id
    };
  } catch (err) {
    return {
      sent: false,
      mode: 'live',
      error: err instanceof Error ? err.message : 'Unknown email delivery error'
    };
  }
}
