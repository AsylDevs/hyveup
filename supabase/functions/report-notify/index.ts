// Edge Function "report-notify": e-mails the owner about new reports ("Melden") and new company
// accounts waiting for verification (logic in handler.ts).
// Deployed by .github/workflows/supabase-functions.yml with JWT verification on (the app calls it
// with the signed-in person's session), using these secrets:
//   SMTP_USER, SMTP_PASS, SMTP_SENDER_EMAIL  Brevo SMTP login and sender (same as the waitlist)
//   SMTP_HOST, SMTP_PORT                     optional, default smtp-relay.brevo.com:465
//   BREVO_API_KEY                            optional: send through Brevo's HTTP API instead of SMTP
//   REPORTS_TO                               optional, comma-separated; default asylbekbug@gmail.com
//   APP_URL                                  optional, default https://hyveup.de
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6.10.1';

import { defaultAllowedOrigin, handle, type Mail, type PendingCompany, type PendingReport } from './handler.ts';

const env = (name: string, fallback = '') => Deno.env.get(name) || fallback;

const supabase = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

const sender = { name: 'hyve up', email: env('SMTP_SENDER_EMAIL', 'noreply@hyveup.de') };
const projectRef = new URL(env('SUPABASE_URL', 'https://unknown.supabase.co')).hostname.split('.')[0];

async function sendWithBrevoApi(mail: Mail, apiKey: string): Promise<void> {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender,
      to: mail.to.map((email) => ({ email })),
      ...(mail.replyTo ? { replyTo: { email: mail.replyTo } } : {}),
      subject: mail.subject,
      htmlContent: mail.html,
      textContent: mail.text,
      tags: ['report'],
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
    replyTo: mail.replyTo,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });
}

Deno.serve((request) =>
  handle(request, {
    claim: async (limit) => {
      const { data, error } = await supabase.rpc('claim_report_notifications', { p_limit: limit });
      if (error) throw new Error(`claim_report_notifications: ${error.message}`);
      return (data ?? []) as PendingReport[];
    },
    release: async (ids) => {
      const { error } = await supabase.rpc('release_report_notifications', { p_ids: ids });
      if (error) throw new Error(`release_report_notifications: ${error.message}`);
    },
    claimCompanies: async (limit) => {
      const { data, error } = await supabase.rpc('claim_company_notifications', { p_limit: limit });
      if (error) throw new Error(`claim_company_notifications: ${error.message}`);
      return (data ?? []) as PendingCompany[];
    },
    releaseCompanies: async (ids) => {
      const { error } = await supabase.rpc('release_company_notifications', { p_ids: ids });
      if (error) throw new Error(`release_company_notifications: ${error.message}`);
    },
    sendMail: (mail) => {
      const apiKey = env('BREVO_API_KEY');
      return apiKey ? sendWithBrevoApi(mail, apiKey) : sendWithSmtp(mail);
    },
    to: env('REPORTS_TO', 'asylbekbug@gmail.com')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    appUrl: env('APP_URL', 'https://hyveup.de').replace(/\/$/, ''),
    dashboardUrl: `https://supabase.com/dashboard/project/${projectRef}/editor`,
    isAllowedOrigin: defaultAllowedOrigin,
    log: (message, error) => console.error(message, error),
  }),
);
