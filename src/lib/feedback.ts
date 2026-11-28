import { company } from '@/content/legal';

/**
 * "Feedback senden" in Profil: an e-mail to the hyve up team, prefilled so testers only have to
 * write what they noticed. The app version and platform go along (they help to find the bug);
 * nothing else about the person.
 */
export function feedbackMailto({ version, platform, company: isCompany }: { version: string; platform: string; company?: boolean }) {
  const subject = 'Feedback zur hyve up App';
  const greeting = isCompany ? 'Was ist Ihnen aufgefallen? Was fehlt Ihnen?' : 'Was ist dir aufgefallen? Was fehlt dir?';
  const body = `${greeting}\n\n\n\n—\nApp ${version} (${platform})`;
  return `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
