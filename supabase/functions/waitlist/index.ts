// Edge Function "waitlist": the landing page's waitlist with double opt-in (logic in handler.ts).
// Deployed by .github/workflows/supabase-functions.yml with --no-verify-jwt (the landing page has no
// session), using these secrets, which the workflow sets from the GitHub secrets:
//   SMTP_USER, SMTP_PASS, SMTP_SENDER_EMAIL  Brevo SMTP login and sender (same as the sign-up codes)
//   SMTP_HOST, SMTP_PORT                     optional, default smtp-relay.brevo.com:465 (Supabase
//                                            blocks outgoing ports 25 and 587)
//   BREVO_API_KEY                            optional: send through Brevo's HTTP API instead of SMTP
//   WAITLIST_PAGE_URL                        optional, default https://hyveup.de/willkommen
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6.10.1';

import { defaultAllowedOrigin, handle, type Mail } from './handler.ts';

const env = (name: string, fallback = '') => Deno.env.get(name) ?? fallback;

const supabase = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const sender = { name: 'hyve up', email: env('SMTP_SENDER_EMAIL', 'noreply@hyveup.de') };

async function sendWithBrevoApi(mail: Mail, apiKey: string): Promise<void> {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender,
      to: [{ email: mail.to }],
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
      headers: { 'List-Unsubscribe': `<${mail.unsubscribeUrl}>` },
      tags: ['waitlist'],
    }),
  });
  if (!response.ok) throw new Error(`Brevo answered ${response.status}: ${await response.text()}`);
}

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

async function sendWithSmtp(mail: Mail): Promise<void> {
  const port = Number(env('SMTP_PORT', '465'));
  transport ??= nodemailer.createTransport({
    host: env('SMTP_HOST', 'smtp-relay.brevo.com'),
    port,
    secure: port === 465,
    auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
  });
  await transport.sendMail({
    from: { name: sender.name, address: sender.email },
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    list: { unsubscribe: mail.unsubscribeUrl },
  });
}

Deno.serve((request) =>
  handle(request, {
    rpc: async (fn, args) => {
      const { data, error } = await supabase.rpc(fn, args);
      if (error) throw new Error(`${fn}: ${error.message}`);
      return data;
    },
    sendMail: (mail) => {
      const apiKey = env('BREVO_API_KEY');
      return apiKey ? sendWithBrevoApi(mail, apiKey) : sendWithSmtp(mail);
    },
    pageUrl: env('WAITLIST_PAGE_URL', 'https://hyveup.de/willkommen').replace(/\/$/, ''),
    isAllowedOrigin: defaultAllowedOrigin,
    log: (message, error) => console.error(message, error),
  }),
);
