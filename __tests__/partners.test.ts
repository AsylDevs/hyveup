import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import { createMockBackend } from '@/api/mock';
import { createSupabaseBackend } from '@/api/supabase';
import type { AdminPartnerWeek } from '@/api/types';
import { ADMIN_ONLY, betaWeekRows } from '@/lib/admin';
import { berlinDay, berlinWeek, eventWhen, inWeek, organizerLink, partnerLines, partnerMail, partnerShort, quietTwoWeeks, sortPartners, weekLabel, welcomeMail, whatsappLink } from '@/lib/partners';
import { events } from '@/data/events';

const partner = (over: Partial<AdminPartnerWeek> = {}): AdminPartnerWeek => ({
  organizerId: 'o1',
  name: 'Bar Neun',
  contactName: 'Kai Wirt',
  email: 'kai@bar-neun.de',
  phone: '0151 2345678',
  status: 'verified',
  weekFrom: '2026-11-23',
  weekTo: '2026-11-29',
  eventsWeek: 3,
  viewsWeek: 25,
  savesWeek: 12,
  vouchersWeek: 5,
  savesPrevWeek: 4,
  vouchersPrevWeek: 1,
  savesTotal: 40,
  vouchersTotal: 9,
  ...over,
});

describe('partner weeks', () => {
  it('finds Monday to Sunday in German time', () => {
    // 22:30 UTC on Sunday 29 Nov is 23:30 in München: still the week of the 23rd.
    expect(berlinWeek(0, Date.parse('2026-11-29T22:30:00Z'))).toEqual({ from: '2026-11-23', to: '2026-11-29' });
    // 23:30 UTC on Sunday is Monday 00:30 in München: a new week.
    expect(berlinWeek(0, Date.parse('2026-11-29T23:30:00Z'))).toEqual({ from: '2026-11-30', to: '2026-12-06' });
    expect(berlinWeek(1, Date.parse('2026-11-30T08:00:00Z'))).toEqual({ from: '2026-11-23', to: '2026-11-29' });
    expect(berlinWeek(1, Date.parse('2027-01-04T08:00:00Z'))).toEqual({ from: '2026-12-28', to: '2027-01-03' });
    expect(berlinDay('2026-07-01T22:30:00Z')).toBe('2026-07-02');
    const week = { from: '2026-11-23', to: '2026-11-29' };
    expect(inWeek('2026-11-23', week)).toBe(true);
    expect(inWeek('2026-11-29T22:59:00Z', week)).toBe(true);
    expect(inWeek('2026-11-29T23:01:00Z', week)).toBe(false);
    expect(inWeek(undefined, week)).toBe(false);
    expect(weekLabel('2026-11-23', '2026-11-29')).toBe('23.11.–29.11.2026');
    expect(weekLabel('2026-12-28', '2027-01-03')).toBe('28.12.2026–03.01.2027');
  });

  it('writes the Monday mail with the real numbers', () => {
    const mail = partnerMail(partner());
    expect(mail.subject).toBe('Ihre hyve-up-Woche 23.11.–29.11.');
    expect(mail.body).toBe(
      'Hallo Kai,\n\nIhre Zahlen von letzter Woche:\n\n- 3 Events auf der Karte\n- 25 Aufrufe Ihrer Event-Seiten\n- 12× gemerkt (insgesamt 40)\n- 5 Voucher gesichert (insgesamt 9)\n\nViele Grüße\nIhr hyve up Team',
    );
    expect(partnerMail(partner(), true).body).toContain('Ihre Zahlen dieser Woche (bis heute):');
    expect(partnerLines(partner({ eventsWeek: 1, viewsWeek: 1, savesTotal: 1200 }))).toEqual([
      '1 Event auf der Karte',
      '1 Aufruf Ihrer Event-Seiten',
      '12× gemerkt (insgesamt 1.200)',
      '5 Voucher gesichert (insgesamt 9)',
    ]);
    // Without a contact person, the team is greeted.
    expect(partnerMail(partner({ contactName: undefined })).body.startsWith('Hallo Team von Bar Neun,')).toBe(true);
  });

  it('is honest about small numbers and suggests a change after two quiet weeks', () => {
    const small = partner({ savesWeek: 0, vouchersWeek: 0 });
    expect(quietTwoWeeks(small)).toBe(false);
    expect(partnerMail(small).body).toContain('Wir starten gerade, die Zahlen wachsen mit jedem Partner.');
    expect(partnerMail(small).body).toContain('- 0× gemerkt (insgesamt 40)');

    const quiet = partner({ savesWeek: 0, vouchersWeek: 0, savesPrevWeek: 0, vouchersPrevWeek: 0 });
    expect(quietTwoWeeks(quiet)).toBe(true);
    const body = partnerMail(quiet).body;
    expect(body).not.toContain('0× gemerkt');
    expect(body).toContain('Ein Vorschlag');
    const none = partnerMail({ ...quiet, eventsWeek: 0 }).body;
    expect(none).toContain('In den letzten zwei Wochen gab es bei hyve up keine Events von Ihnen');
  });

  it('has a short text and a WhatsApp link for mobile numbers only', () => {
    expect(partnerShort(partner())).toBe('Hi Kai, eure hyve-up-Woche: 3 Events, 25 Aufrufe, 12× gemerkt, 5 Voucher. Schönen Montag!');
    expect(partnerShort(partner({ contactName: undefined, eventsWeek: 1 }))).toMatch(/^Hi, eure hyve-up-Woche: 1 Event,/);
    expect(whatsappLink('0151 2345678', 'Hi & so')).toBe('https://wa.me/491512345678?text=Hi%20%26%20so');
    expect(whatsappLink('+49 176 12345678', 'x')).toBe('https://wa.me/4917612345678?text=x');
    expect(whatsappLink('0049 160 1234567', 'x')).toBe('https://wa.me/491601234567?text=x');
    expect(whatsappLink('089 2345678', 'x')).toBeUndefined();
    expect(whatsappLink(undefined, 'x')).toBeUndefined();
  });

  it('sorts the busiest partners first', () => {
    const list = sortPartners([
      partner({ organizerId: 'a', name: 'Zeta', vouchersWeek: 0, savesWeek: 0, viewsWeek: 0 }),
      partner({ organizerId: 'b', name: 'Alpha', vouchersWeek: 0, savesWeek: 0, viewsWeek: 0 }),
      partner({ organizerId: 'c', name: 'Mitte', vouchersWeek: 0, savesWeek: 3 }),
      partner({ organizerId: 'd', name: 'Top', vouchersWeek: 2 }),
    ]);
    expect(list.map((p) => p.organizerId)).toEqual(['d', 'c', 'b', 'a']);
  });
});

describe('partner numbers on the mock', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('counts each company\'s week, for the team only', async () => {
    const api = createMockBackend();
    await api.auth.signUp({ email: 'a@bar.de', password: 'supersecret', type: 'company', orgName: 'Bar A', phone: '089 1', address: 'Weg 1, München' });
    const company = await api.auth.verifySignUp('a@bar.de', '123456');
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, ...fields } = events[0];
    const today = berlinDay(Date.now());
    const created = await api.events.create({ ...fields, title: 'Heute bei Bar A', date: today });
    await api.auth.signOut();
    await api.auth.signUp({ email: 'b@bar.de', password: 'supersecret', type: 'company', orgName: 'Bar B', phone: '089 2', address: 'Weg 2, München' });
    const rejected = await api.auth.verifySignUp('b@bar.de', '123456');
    await api.auth.signOut();

    await api.auth.signIn('emma@example.com', 'secret');
    await api.likes.set(created.id, true);
    await expect(api.admin.partnerNumbers(1)).rejects.toThrow(ADMIN_ONLY);
    await api.auth.signOut();

    await api.auth.signIn('team@hyveup.de', 'secret');
    await api.admin.setVerification(rejected.organizerId!, 'rejected');
    const [row, ...rest] = await api.admin.partnerNumbers(0);
    expect(rest).toHaveLength(0);
    expect(row).toMatchObject({ organizerId: company.organizerId, name: 'Bar A', email: 'a@bar.de', eventsWeek: 1, savesWeek: 1, savesTotal: 1, vouchersWeek: 0, status: 'pending' });
    expect(row.weekFrom <= today && today <= row.weekTo).toBe(true);
    const [last] = await api.admin.partnerNumbers(1);
    expect(last).toMatchObject({ eventsWeek: 0, savesWeek: 0, savesPrevWeek: 0, savesTotal: 1 });
    await expect(api.admin.partnerNumbers(53)).rejects.toBeTruthy();
  });
});

describe('partner numbers on Supabase', () => {
  it('maps the rows', async () => {
    const calls: unknown[][] = [];
    const fake = {
      rpc: async (name: string, params: unknown) => {
        calls.push([name, params]);
        return {
          data: [
            {
              organizer_id: 'o1',
              name: 'Bar',
              contact_name: null,
              email: 'a@bar.de',
              phone: '0151 1',
              verification_status: 'verified',
              week_from: '2026-11-23',
              week_to: '2026-11-29',
              events_week: 2,
              views_week: '7',
              saves_week: 3,
              vouchers_week: 1,
              saves_prev_week: 0,
              vouchers_prev_week: 0,
              saves_total: 10,
              vouchers_total: 2,
            },
          ],
          error: null,
        };
      },
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'asylbekbug@gmail.com' } } }, error: null }) },
    };
    const api = createSupabaseBackend('https://abc.supabase.co', 'key', fake as unknown as SupabaseClient);
    expect(await api.admin.partnerNumbers(1)).toEqual([
      {
        organizerId: 'o1',
        name: 'Bar',
        contactName: undefined,
        email: 'a@bar.de',
        phone: '0151 1',
        status: 'verified',
        weekFrom: '2026-11-23',
        weekTo: '2026-11-29',
        eventsWeek: 2,
        viewsWeek: 7,
        savesWeek: 3,
        vouchersWeek: 1,
        savesPrevWeek: 0,
        vouchersPrevWeek: 0,
        savesTotal: 10,
        vouchersTotal: 2,
      },
    ]);
    expect(calls).toContainEqual(['admin_partner_numbers', { p_weeks_back: 1 }]);
  });
});

describe('beta weeks', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('lists the scorecard in German', () => {
    const rows = Object.fromEntries(
      betaWeekRows({
        weekFrom: '2027-01-04',
        weekTo: '2027-01-10',
        peopleNew: 30,
        peopleTotal: 1200,
        active: 12,
        returning: 4,
        saves: 40,
        vouchers: 6,
        views: 900,
        events: 22,
        organizersActive: 9,
        companiesVerified: 14,
        waitlist: 310,
      }).map((r) => [r.label, r.value]),
    );
    expect(rows['Neue Personen']).toBe('30 (gesamt 1.200)');
    expect(rows.Aktiv).toBe('12 (4 wiederkehrend)');
    expect(rows['Echte Events']).toBe('22 von 9 Veranstaltern');
    expect(rows.Warteliste).toBe('310');
  });

  it('counts the weeks on the mock without the team, newest first', async () => {
    const api = createMockBackend();
    await api.auth.signIn('emma@example.com', 'secret');
    await api.likes.set(events[0].id, true);
    await expect(api.admin.betaWeeks(2)).rejects.toThrow(ADMIN_ONLY);
    await api.auth.signOut();
    await api.auth.signIn('team@hyveup.de', 'secret');
    await api.likes.set(events[1].id, true);
    const weeks = await api.admin.betaWeeks(3);
    expect(weeks).toHaveLength(3);
    expect(weeks.map((w) => w.weekFrom)).toEqual([berlinWeek(0).from, berlinWeek(1).from, berlinWeek(2).from]);
    // Emma's save counts, the team's doesn't.
    expect(weeks[0]).toMatchObject({ saves: 1, active: 1, returning: 0 });
    expect(weeks[1]).toMatchObject({ saves: 0, active: 0 });
    await expect(api.admin.betaWeeks(0)).rejects.toBeTruthy();
  });

  it('maps the Supabase rows', async () => {
    const fake = {
      rpc: async (name: string, params: unknown) => ({
        data: name === 'admin_beta_weeks' && (params as { p_weeks: number }).p_weeks === 6
          ? [{ week_from: '2027-01-04', week_to: '2027-01-10', people_new: 3, people_total: '40', active: 5, returning_people: 2, saves: 12, vouchers: 3, views: 200, events: 8, organizers_active: 4, companies_verified: 5, waitlist: 30 }]
          : null,
        error: null,
      }),
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'asylbekbug@gmail.com' } } }, error: null }) },
    };
    const api = createSupabaseBackend('https://abc.supabase.co', 'key', fake as unknown as SupabaseClient);
    expect(await api.admin.betaWeeks(6)).toEqual([
      { weekFrom: '2027-01-04', weekTo: '2027-01-10', peopleNew: 3, peopleTotal: 40, active: 5, returning: 2, saves: 12, vouchers: 3, views: 200, events: 8, organizersActive: 4, companiesVerified: 5, waitlist: 30 },
    ]);
  });
});

describe('welcome mail', () => {
  const company = { organizerId: 'o 1', name: 'Bar Neun', contactName: 'Kai Wirt', status: 'verified' as const };
  const welcome = {
    eventId: 'e1',
    title: 'Neun Uhr Party',
    date: '2026-12-04',
    start: '22:00',
    dealTitle: 'Freigetränk',
    dealCode: 'HYVE9',
    dealTerms: 'Bis 23 Uhr, ab 18',
  };

  it('formats the date with the weekday', () => {
    expect(eventWhen('2026-12-04', '22:00')).toBe('Fr., 4.12.2026, 22:00 Uhr');
    expect(eventWhen('2027-01-10')).toBe('So., 10.1.2027');
    expect(organizerLink('o 1')).toBe('https://hyveup.de/organizer/o%201');
  });

  it('has the page, the verified sentence, the deal and the note for the door', () => {
    const { subject, body } = welcomeMail(company, welcome, '+49 1521 0689361');
    expect(subject).toBe('Bar Neun ist live auf hyve up');
    expect(body.startsWith('Hallo Kai,\n\nIhre Seite ist online: https://hyveup.de/organizer/o%201 (Ihr Event: „Neun Uhr Party“, Fr., 4.12.2026, 22:00 Uhr).')).toBe(true);
    expect(body).toContain('daher der lila Haken');
    expect(body).toContain('zeigen Ihnen den Code HYVE9 auf dem Handy');
    expect(body).toContain('Wie heißt Ihr Instagram-Konto?');
    expect(body).toContain('Viele Grüße\nIhr hyve up Team\n\n---\nhyve up Deal: Freigetränk');
    expect(body).toContain('Gilt: Bis 23 Uhr, ab 18. Einmal pro Person.');
    expect(body).toContain('Fragen: hyve up Team, +49 1521 0689361');
    expect(body).not.toContain('[');
  });

  it('leaves out the verified sentence and the deal parts when there are none', () => {
    const { body } = welcomeMail(
      { ...company, contactName: undefined, status: 'pending' },
      { eventId: 'e1', title: 'Quiz', date: '2026-12-06', start: '19:30' },
      '+49 1521 0689361',
    );
    expect(body.startsWith('Hallo Team von Bar Neun,')).toBe(true);
    expect(body).not.toContain('lila Haken');
    expect(body).not.toContain('Code');
    expect(body).not.toContain('---');
    expect(body.endsWith('Viele Grüße\nIhr hyve up Team')).toBe(true);
  });

  it('writes "Einmal pro Person" without terms and keeps a full stop once', () => {
    const noTerms = welcomeMail(company, { ...welcome, dealTerms: undefined }, '0');
    expect(noTerms.body).toContain('beim Event „Neun Uhr Party“ (Fr., 4.12.2026, 22:00 Uhr).\nEinmal pro Person.');
    const dot = welcomeMail(company, { ...welcome, dealTerms: 'Nur Freitag.' }, '0');
    expect(dot.body).toContain('Gilt: Nur Freitag. Einmal pro Person.');
  });
});
