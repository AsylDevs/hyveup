/**
 * The "Website" of an event (a ticket shop, the venue's page, an Instagram post), as typed in
 * Erstelle: checked, completed with https:// when the scheme is missing, and shown on the event
 * page by its host name. Only http(s) links are ever stored or opened.
 */

export const WEBSITE_MAX = 500;

export const WEBSITE_INVALID = 'Bitte gib einen gültigen Link an, z. B. https://tickets.de/dein-event.';

/** The link to store, null for an empty field, or an error message (German) to show. */
export function normalizeWebsite(text: string): { url: string | null } | { error: string } {
  const value = text.trim();
  if (!value) return { url: null };
  if (/\s/.test(value)) return { error: WEBSITE_INVALID };
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(value);
  if (hasScheme && !/^https?:\/\//i.test(value)) return { error: WEBSITE_INVALID };
  const url = hasScheme ? value : `https://${value.replace(/^\/+/, '')}`;
  const host = hostOf(url);
  if (!host || !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(host)) return { error: WEBSITE_INVALID };
  if (url.length > WEBSITE_MAX) return { error: 'Der Link ist zu lang (höchstens 500 Zeichen).' };
  return { url };
}

/** Whether a stored link may be opened (http or https only). */
export function isOpenableWebsite(url: string | null | undefined): url is string {
  return !!url && /^https?:\/\/[^\s]+$/i.test(url);
}

/** "eventim.de" for "https://www.eventim.de/event/…": what the event page shows. */
export function websiteLabel(url: string): string {
  return (hostOf(url) ?? url).replace(/^www\./i, '');
}

function hostOf(url: string): string | null {
  const match = /^https?:\/\/([^/?#:@]+)(?::\d+)?(?:[/?#]|$)/i.exec(url);
  return match ? match[1].toLowerCase() : null;
}
