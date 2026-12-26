import type { VercelRequest, VercelResponse } from '@vercel/node';

const RESEND_API_URL = 'https://api.resend.com/emails';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const { name, email, message, _gotcha } = (req.body ?? {}) as Record<string, unknown>;

  // Bots fill hidden fields; humans don't. Pretend success without sending.
  if (_gotcha) {
    return res.status(200).json({ ok: true });
  }

  // The body is untrusted JSON, so a field can be any type, not just a string.
  if (!isFilled(name) || !isFilled(email) || !isFilled(message)) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('RESEND_API_KEY is not set.');
    return res.status(500).json({ error: 'Email service is not configured.' });
  }

  const to = process.env.CONTACT_TO_EMAIL ?? 'edwardmagongo123@gmail.com';
  const from = process.env.CONTACT_FROM_EMAIL ?? 'Portfolio Contact <onboarding@resend.dev>';

  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: email,
        subject: `New message from ${name}`,
        html: [
          `<p><strong>Name:</strong> ${escapeHtml(name)}</p>`,
          `<p><strong>Email:</strong> ${escapeHtml(email)}</p>`,
          `<p><strong>Message:</strong></p>`,
          `<p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`,
        ].join(''),
      }),
    });

    if (!response.ok) {
      console.error('Resend request failed', response.status, await response.text());
      return res.status(502).json({ error: 'Failed to send message.' });
    }

    return res.status(200).json({ ok: true });
  } catch (cause) {
    console.error('Resend request errored', cause);
    return res.status(502).json({ error: 'Failed to send message.' });
  }
}
