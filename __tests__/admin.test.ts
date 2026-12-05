import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import { createMockBackend } from '@/api/mock';
import { createSupabaseBackend } from '@/api/supabase';
import { ApiError, type AdminNumbers, type NewEventInput } from '@/api/types';
import { ADMIN_ONLY, LAST_TEAM_MEMBER, NO_COMPANY_ACCOUNT, ORGANIZER_EXISTS, ORGANIZER_NAME_TAKEN, REOPEN_TAKEN, berlinDateTime, eventOrganizerId, teamOrganizerInput, mailto, numberRows, overdue, reasonLabel, reportAnswer } from '@/lib/admin';
import { events } from '@/data/events';
import { canEditEvent } from '@/lib/editing';

import { answerTemplates, companyMail, reportMail } from '../supabase/functions/report-notify/handler';

describe('Verwaltung helpers', () => {
  const numbers: AdminNumbers = {
    people: 1200,
    peopleWeek: 14,
    companies: 5,
    companiesPending: 2,
    eventsUpcoming: 21,
    savesWeek: 0,
    vouchersWeek: 3,
    viewsWeek: 400,
    waitlist: 7,
    reportsOpen: 1,
    errorsDay: 0,
  };

  it('lists the numbers in German', () => {
    const rows = Object.fromEntries(numberRows(numbers).map((r) => [r.label, r.value]));
    expect(rows.Personen).toBe('1.200 (+14)');
    expect(rows.Unternehmen).toBe('5 (2 warten)');
    expect(rows['Echte kommende Events']).toBe('21');
    expect(rows['Gemerkt (7 Tage)']).toBe('0');
    expect(numberRows({ ...numbers, peopleWeek: 0, companiesPending: 0 }).slice(0, 2).map((r) => r.value)).toEqual(['1.200', '5']);
  });

  it('shows times in München and flags reports open for over a day', () => {
    expect(berlinDateTime('2026-11-28T00:05:00Z')).toBe('28.11.2026, 01:05');
    expect(berlinDateTime('2026-07-01T22:30:00Z')).toBe('02.07.2026, 00:30');
    expect(berlinDateTime('kaputt')).toBe('');
    const now = Date.parse('2026-11-28T12:00:00Z');
    expect(overdue({ status: 'open', createdAt: '2026-11-27T11:00:00Z' }, now)).toBe(true);
    expect(overdue({ status: 'open', createdAt: '2026-11-27T13:00:00Z' }, now)).toBe(false);
    expect(overdue({ status: 'resolved', createdAt: '2026-11-01T00:00:00Z' }, now)).toBe(false);
    expect(reasonLabel('scam')).toBe('Betrug oder Spam');
  });

  it('answers the reporter with the same texts as the report e-mail', () => {
    for (const target of ['event', 'organizer'] as const) {
      for (const reporterName of ['Ben Kraus', undefined]) {
        const templates = answerTemplates({
          id: 'r1',
          target_type: target,
          target_id: 'x',
          target_name: 'The Party',
          reason: 'scam',
          details: null,
          reporter_name: reporterName ?? null,
          reporter_email: 'ben@example.com',
          created_at: '2026-11-28T00:00:00Z',
        });
        const ours = (['received', 'resolved', 'rejected'] as const).map((kind) => reportAnswer({ target, targetName: 'The Party', reporterName }, kind));
        expect(ours).toEqual(templates.map(({ subject, body }) => ({ subject, body })));
      }
    }
    expect(mailto('a b@x.de', 'Hallo & so', 'Zeile\n2')).toBe('mailto:a%20b%40x.de?subject=Hallo%20%26%20so&body=Zeile%0A2');
  });
});

describe('organizers without an account', () => {
  it('cleans the new organizer and names the first problem', () => {
    expect(teamOrganizerInput({ name: '  Sing   Circle ', email: ' Hello@SingCircle.de ', address: '' })).toEqual({
      name: 'Sing Circle',
      email: 'hello@singcircle.de',
    });
    expect(teamOrganizerInput({ name: ' ', email: '', address: '' })).toEqual({ error: 'Bitte gib den Namen des Veranstalters ein.' });
    expect(teamOrganizerInput({ name: 'A', email: 'kein-at', address: '' })).toEqual({ error: 'Bitte prüf die E-Mail-Adresse.' });
    expect(teamOrganizerInput({ name: 'A', email: '', address: 'LEGAL Club' })).toEqual({ name: 'A', address: 'LEGAL Club' });
  });

  it('picks the organizer a new event goes under', () => {
    expect(eventOrganizerId({ organizerId: 'team-1' }, undefined)).toBe('team-1');
    expect(eventOrganizerId({}, 'org-bar')).toBe('org-bar');
    expect(eventOrganizerId({}, undefined)).toBeUndefined();
    // A copy keeps the team organizer, but not a person's own name.
    expect(eventOrganizerId({}, undefined, { organizer: { id: 'team-1' } })).toBe('team-1');
    expect(eventOrganizerId({}, undefined, { organizer: { id: 'user:u1' } })).toBeUndefined();
    expect(eventOrganizerId({}, 'org-bar', { organizer: { id: 'org-bar' } })).toBe('org-bar');
  });

  it('lets the team post for them on the mock', async () => {
    await AsyncStorage.clear();
    const api = createMockBackend();
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, popular: _p, eventOfTheDay: _e, createdBy: _c, ...fields } = events[0];
    const input: NewEventInput = { ...fields, title: 'Sing Circle Abend', date: '2099-12-10' };

    await api.auth.signIn('emma@example.com', 'secret');
    await expect(api.admin.createOrganizer({ name: 'Sing Circle' })).rejects.toThrow(ADMIN_ONLY);
    await api.auth.signOut();

    await api.auth.signIn('team@hyveup.de', 'secret');
    const id = await api.admin.createOrganizer({ name: 'Sing Circle', email: 'hello@singcircle.de' });
    await expect(api.admin.createOrganizer({ name: 'sing circle' })).rejects.toThrow(ORGANIZER_EXISTS);
    const event = await api.events.create({ ...input, organizerId: id });
    expect(event.organizer).toMatchObject({ id, name: 'Sing Circle', verified: true });
    // Not under a sample organizer.
    await expect(api.events.create({ ...input, organizerId: events[0].organizer.id })).rejects.toThrow(ADMIN_ONLY);
    // A copy stays under Sing Circle; editing keeps it there.
    const copy = await api.events.create({ ...input, date: '2099-12-17', copyMediaFrom: event.id });
    expect(copy.organizer.id).toBe(id);
    expect((await api.events.update(event.id, { ...input, title: 'Weihnachtssingen' })).organizer.id).toBe(id);
    expect(await api.admin.teamOrganizers()).toEqual([
      expect.objectContaining({ organizerId: id, name: 'Sing Circle', email: 'hello@singcircle.de', events: 2, upcomingEvents: 2 }),
    ]);
    expect((await api.organizers.get(id))?.name).toBe('Sing Circle');
    expect((await api.events.list({ organizerId: id })).map((e) => e.id).sort()).toEqual([copy.id, event.id].sort());
    // Not a company account.
    expect((await api.admin.companies()).some((c) => c.organizerId === id)).toBe(false);
    await api.auth.signOut();

    await api.auth.signIn('emma@example.com', 'secret');
    await expect(api.events.create({ ...input, organizerId: id })).rejects.toThrow(ADMIN_ONLY);
  });

  it('lets the team correct an organizer on the mock', async () => {
    await AsyncStorage.clear();
    const api = createMockBackend();
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, popular: _p, eventOfTheDay: _e, createdBy: _c, ...fields } = events[0];
    await api.auth.signIn('team@hyveup.de', 'secret');
    const id = await api.admin.createOrganizer({ name: 'Sing Circel', email: 'hello@singcircle.de', address: 'LEGAL' });
    const other = await api.admin.createOrganizer({ name: 'Chorwerk' });
    const event = await api.events.create({ ...fields, title: 'Sing Circle Abend', date: '2099-12-10', organizerId: id });

    await expect(api.admin.updateOrganizer(other, { name: 'sing circel' })).rejects.toThrow(ORGANIZER_NAME_TAKEN);
    // Not the sample organizers.
    await expect(api.admin.updateOrganizer(events[0].organizer.id, { name: 'Weg' })).rejects.toThrow(ADMIN_ONLY);
    await api.admin.updateOrganizer(id, { name: 'Sing Circle', email: 'team@singcircle.de' });
    const [changed] = (await api.admin.teamOrganizers()).filter((o) => o.organizerId === id);
    expect(changed).toMatchObject({ name: 'Sing Circle', email: 'team@singcircle.de', address: undefined, events: 1 });
    expect((await api.events.get(event.id))?.organizer).toMatchObject({ id, name: 'Sing Circle', verified: true });
    expect((await api.organizers.get(id))?.name).toBe('Sing Circle');
    await api.auth.signOut();

    await api.auth.signIn('emma@example.com', 'secret');
    await expect(api.admin.updateOrganizer(id, { name: 'Weg' })).rejects.toThrow(ADMIN_ONLY);
    await expect(api.admin.setOrganizerLogo(id, null)).rejects.toThrow(ADMIN_ONLY);
    await api.auth.signOut();

    // The team sets its logo: the event and the profile show it, the list too; then removes it.
    await api.auth.signIn('team2@hyveup.de', 'secret');
    await expect(api.admin.setOrganizerLogo(events[0].organizer.id, null)).rejects.toThrow(ADMIN_ONLY);
    const logo = await api.admin.setOrganizerLogo(id, { uri: 'x', data: 'AAAA' });
    expect(logo).toBe('data:image/jpeg;base64,AAAA');
    expect((await api.events.get(event.id))?.organizer.logo).toEqual({ uri: logo });
    expect((await api.organizers.get(id))?.logo).toEqual({ uri: logo });
    expect((await api.admin.teamOrganizers()).find((o) => o.organizerId === id)?.logo).toBe(logo);
    expect(await api.admin.setOrganizerLogo(id, null)).toBeNull();
    expect((await api.events.get(event.id))?.organizer.logo).toBeUndefined();
  });

  it('decides who may change an event', () => {
    const team = { organizer: { id: 't1', name: 'Sing Circle', teamManaged: true }, createdBy: 'a' };
    expect(canEditEvent(team, { id: 'a' })).toBe(true);
    expect(canEditEvent(team, { id: 'b', admin: true })).toBe(true);
    expect(canEditEvent(team, { id: 'b' })).toBe(false);
    expect(canEditEvent(team, null)).toBe(false);
    // A team member's private event, and the sample events, stay with their creator.
    expect(canEditEvent({ organizer: { id: 'user:a', name: 'A' }, createdBy: 'a' }, { id: 'b', admin: true })).toBe(false);
    expect(canEditEvent({ organizer: { id: 'n-club', name: 'Club N!' } }, { id: 'b', admin: true })).toBe(false);
    expect(canEditEvent(undefined, { id: 'a' })).toBe(false);
  });

  it('lets every team member change the events of the team organizers on the mock', async () => {
    await AsyncStorage.clear();
    const api = createMockBackend();
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, popular: _p, eventOfTheDay: _e, createdBy: _c, ...fields } = events[0];
    const input: NewEventInput = { ...fields, title: 'Sing Circle Abend', date: '2099-12-10', deal: { type: 'drink', title: 'Ein Getränk', description: '', code: 'SING', terms: '' } };
    await api.auth.signIn('team@hyveup.de', 'secret');
    const id = await api.admin.createOrganizer({ name: 'Sing Circle' });
    const shared = await api.events.create({ ...input, organizerId: id });
    const privat = await api.events.create({ ...input, title: 'Nur meins', deal: undefined });
    expect(shared.organizer.teamManaged).toBe(true);
    await api.auth.signOut();

    const second = await api.auth.signIn('team2@hyveup.de', 'secret');
    expect(second.admin).toBe(true);
    const seen = await api.events.get(shared.id);
    expect(seen?.organizer.teamManaged).toBe(true);
    expect(seen?.deal?.code).toBe('SING');
    expect(canEditEvent(seen, second)).toBe(true);
    const changed = await api.events.update(shared.id, { ...input, title: 'Weihnachtssingen' });
    expect(changed).toMatchObject({ title: 'Weihnachtssingen', createdBy: shared.createdBy, organizer: { id } });
    const copy = await api.events.create({ ...input, date: '2099-12-17', copyMediaFrom: shared.id });
    expect(copy.organizer.id).toBe(id);
    // Not the first member's private event.
    expect(canEditEvent(await api.events.get(privat.id), second)).toBe(false);
    await expect(api.events.update(privat.id, input)).rejects.toThrow('Nur wer das Event erstellt hat');
    await expect(api.events.remove(privat.id)).rejects.toThrow('Nur wer das Event erstellt hat');
    await api.events.remove(shared.id);
    expect(await api.events.get(shared.id)).toBeNull();
    await api.auth.signOut();

    await api.auth.signIn('emma@example.com', 'secret');
    expect((await api.events.get(copy.id))?.deal?.code).toBeUndefined();
    await expect(api.events.update(copy.id, input)).rejects.toThrow('Nur wer das Event erstellt hat');
  });

  it("keeps the team's organizer events when the member who entered them deletes the account", async () => {
    await AsyncStorage.clear();
    const api = createMockBackend();
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, popular: _p, eventOfTheDay: _e, createdBy: _c, ...fields } = events[0];
    const input: NewEventInput = { ...fields, title: 'Sing Circle Abend', date: '2099-12-10' };
    await api.auth.signIn('team@hyveup.de', 'secret');
    const id = await api.admin.createOrganizer({ name: 'Sing Circle' });
    const shared = await api.events.create({ ...input, organizerId: id });
    const privat = await api.events.create({ ...input, title: 'Nur meins' });
    await api.auth.deleteAccount();

    expect(await api.events.get(privat.id)).toBeNull();
    const kept = await api.events.get(shared.id);
    expect(kept).toMatchObject({ title: 'Sing Circle Abend', organizer: { id } });
    expect(kept?.createdBy).not.toBe(shared.createdBy);
    const second = await api.auth.signIn('team2@hyveup.de', 'secret');
    expect(kept?.createdBy).toBe(second.id);
    expect(canEditEvent(kept, second)).toBe(true);
  });
});

describe('handing an organizer over to its own company account', () => {
  it('works on the mock', async () => {
    await AsyncStorage.clear();
    const api = createMockBackend();
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, popular: _p, eventOfTheDay: _e, createdBy: _c, ...fields } = events[0];
    const input: NewEventInput = { ...fields, title: 'Sing Circle Abend', date: '2099-12-10', deal: { type: 'drink', title: 'Ein Getränk', description: '', code: 'SING', terms: '' } };
    await api.auth.signIn('team@hyveup.de', 'secret');
    const id = await api.admin.createOrganizer({ name: 'Sing Circle', email: 'hello@singcircle.de' });
    await api.admin.setOrganizerLogo(id, { uri: 'x', data: 'AAAA' });
    const evening = await api.events.create({ ...input, organizerId: id });
    expect((await api.admin.teamOrganizers())[0].account).toBeUndefined();
    await expect(api.admin.handOverOrganizer(id, 'hello@singcircle.de')).rejects.toThrow(NO_COMPANY_ACCOUNT);
    await api.auth.signOut();

    // Sing Circle signs up as a company with the same address and posts an event of its own.
    await api.auth.signUp({ email: 'Hello@SingCircle.de', password: 'supersecret', type: 'company', orgName: 'Sing Circle München', phone: '089 1' });
    const company = await api.auth.verifySignUp('hello@singcircle.de', '123456');
    const ownEvent = await api.events.create({ ...input, title: 'Eigenes Konzert', deal: undefined });
    expect(ownEvent.organizer.id).toBe(company.organizerId);
    await expect(api.admin.handOverOrganizer(id, 'hello@singcircle.de')).rejects.toThrow(ADMIN_ONLY);
    await api.auth.signOut();

    await api.auth.signIn('emma@example.com', 'secret');
    await api.hidden.set('organizer', company.organizerId!, true);
    await api.auth.signOut();

    await api.auth.signIn('team2@hyveup.de', 'secret');
    const [listed] = await api.admin.teamOrganizers();
    expect(listed.account).toEqual({ organizerId: company.organizerId, name: 'Sing Circle München', email: 'hello@singcircle.de' });
    await expect(api.admin.handOverOrganizer(id, 'emma@example.com')).rejects.toThrow(NO_COMPANY_ACCOUNT);
    await expect(api.admin.handOverOrganizer(events[0].organizer.id, 'hello@singcircle.de')).rejects.toThrow(ADMIN_ONLY);
    await api.admin.handOverOrganizer(id, ' HELLO@singcircle.de ');
    expect(await api.admin.teamOrganizers()).toEqual([]);
    expect((await api.admin.companies()).find((c) => c.organizerId === id)).toMatchObject({ name: 'Sing Circle München', status: 'verified' });
    expect((await api.admin.companies()).some((c) => c.organizerId === company.organizerId)).toBe(false);
    // The team can no longer change the event and no longer sees the code.
    const seen = await api.events.get(evening.id);
    expect(seen?.organizer).toMatchObject({ id, name: 'Sing Circle München', verified: true });
    expect(seen?.organizer.teamManaged).toBeFalsy();
    expect(seen?.deal?.code).toBeUndefined();
    await expect(api.events.update(evening.id, input)).rejects.toThrow('Nur wer das Event erstellt hat');
    await expect(api.admin.handOverOrganizer(id, 'hello@singcircle.de')).rejects.toThrow(ADMIN_ONLY);
    await api.auth.signOut();

    // The company finds everything under its organizer and manages it.
    const back = await api.auth.signIn('hello@singcircle.de', 'supersecret');
    expect(back.organizerId).toBe(id);
    expect((await api.events.list({ organizerId: id })).map((e) => e.id).sort()).toEqual([evening.id, ownEvent.id].sort());
    expect((await api.events.get(ownEvent.id))?.organizer.id).toBe(id);
    expect((await api.events.get(evening.id))?.deal?.code).toBe('SING');
    expect((await api.organizers.get(id))?.logo).toEqual({ uri: 'data:image/jpeg;base64,AAAA' });
    expect(canEditEvent(await api.events.get(evening.id), back)).toBe(true);
    expect((await api.events.update(evening.id, { ...input, title: 'Weihnachtssingen' })).title).toBe('Weihnachtssingen');
    await api.auth.signOut();

    // Emma's block moved along.
    await api.auth.signIn('emma@example.com', 'secret');
    expect((await api.hidden.list()).organizers).toEqual([id]);
  });

});

describe('Verwaltung on the mock', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  const signUpCompany = async (api: ReturnType<typeof createMockBackend>, email: string, orgName: string) => {
    await api.auth.signUp({ email, password: 'supersecret', type: 'company', orgName, phone: '089 1', address: 'Weg 1, München' });
    return api.auth.verifySignUp(email, '123456');
  };

  it('is only for the team', async () => {
    const api = createMockBackend();
    await expect(api.admin.companies()).rejects.toBeInstanceOf(ApiError);
    const emma = await api.auth.signIn('emma@example.com', 'secret');
    expect(emma.admin).toBeUndefined();
    await expect(api.admin.numbers()).rejects.toThrow(ADMIN_ONLY);
    await api.auth.signOut();
    expect((await api.auth.signIn('Team@hyveup.de', 'secret')).admin).toBe(true);
    expect((await api.auth.currentProfile())?.admin).toBe(true);
  });

  it('verifies companies and decides reports', async () => {
    const api = createMockBackend();
    const first = await signUpCompany(api, 'a@bar.de', 'Bar A');
    await api.auth.signOut();
    const second = await signUpCompany(api, 'b@bar.de', 'Bar B');
    await api.auth.signOut();

    await api.auth.signIn('emma@example.com', 'secret');
    await api.reports.send({ target: 'event', id: events[0].id, reason: 'scam', details: 'Fake' });
    await api.reports.send({ target: 'organizer', id: first.organizerId!, reason: 'other' });
    await api.auth.signOut();

    await api.auth.signIn('team@hyveup.de', 'secret');
    let list = await api.admin.companies();
    expect(list.map((c) => [c.name, c.status])).toEqual([
      ['Bar B', 'pending'],
      ['Bar A', 'pending'],
    ]);
    expect(list[0]).toMatchObject({ email: 'b@bar.de', phone: '089 1', events: 0 });
    await api.admin.setVerification(first.organizerId!, 'verified');
    list = await api.admin.companies();
    expect(list.map((c) => c.name)).toEqual(['Bar B', 'Bar A']);
    expect(list[1].status).toBe('verified');
    expect((await api.organizers.get(first.organizerId!))?.verified).toBe(true);
    await api.admin.setVerification(second.organizerId!, 'rejected');
    expect((await api.admin.numbers()).companiesPending).toBe(0);

    const open = await api.admin.reports(true);
    expect(open).toHaveLength(2);
    expect(open[0]).toMatchObject({ target: 'event', targetName: events[0].title, reason: 'scam', details: 'Fake', reporterName: 'Emma Schneider', status: 'open' });
    expect(open[1]).toMatchObject({ target: 'organizer', targetName: 'Bar A' });
    expect((await api.admin.numbers()).reportsOpen).toBe(2);
    await api.admin.setReportStatus(open[0].id, 'resolved');
    expect((await api.admin.reports(true)).map((r) => r.id)).toEqual([open[1].id]);
    expect((await api.admin.reports(false))[0]).toMatchObject({ id: open[0].id, status: 'resolved' });

    // Emma reports the same event again: a new open report; the old one can't be reopened.
    await api.auth.signOut();
    await api.auth.signIn('emma@example.com', 'secret');
    await api.reports.send({ target: 'event', id: events[0].id, reason: 'misleading' });
    await api.auth.signOut();
    await api.auth.signIn('team@hyveup.de', 'secret');
    await expect(api.admin.setReportStatus(open[0].id, 'open')).rejects.toThrow(REOPEN_TAKEN);
    expect(await api.admin.reports(true)).toHaveLength(2);
  });

  it('takes a reported event down', async () => {
    const api = createMockBackend();
    const sample = events[0];
    await api.auth.signIn('emma@example.com', 'secret');
    await api.likes.set(sample.id, true);
    await api.reports.send({ target: 'event', id: sample.id, reason: 'scam' });
    await expect(api.admin.removeEvent(sample.id)).rejects.toThrow(ADMIN_ONLY);
    await api.auth.signOut();

    await api.auth.signIn('team@hyveup.de', 'secret');
    const [report] = await api.admin.reports(true);
    expect(report.targetGone).toBe(false);
    await api.admin.removeEvent(sample.id);
    expect(await api.events.get(sample.id)).toBeNull();
    expect((await api.events.list()).some((e) => e.id === sample.id)).toBe(false);
    expect(await api.admin.reports(true)).toHaveLength(0);
    expect((await api.admin.reports(false))[0]).toMatchObject({ id: report.id, status: 'resolved', targetName: sample.title, targetGone: true });
    await expect(api.admin.removeEvent(sample.id)).rejects.toBeInstanceOf(ApiError);
  });
});

describe('Verwaltung on Supabase', () => {
  type Answer = { data: unknown; error: unknown };
  function client(answers: Record<string, Answer>) {
    const calls: unknown[][] = [];
    const removed: [string, string[]][] = [];
    const uploaded: [string, string][] = [];
    const fake = {
      rpc: async (name: string, params: unknown) => {
        calls.push([name, params]);
        return answers[name] ?? { data: null, error: null };
      },
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'asylbekbug@gmail.com' } } }, error: null }) },
      storage: {
        from: (bucket: string) => ({
          upload: async (path: string) => {
            uploaded.push([bucket, path]);
            return { data: { path }, error: null };
          },
          remove: async (paths: string[]) => {
            removed.push([bucket, paths]);
            return { data: [], error: null };
          },
        }),
      },
    };
    return { api: createSupabaseBackend('https://abc.supabase.co', 'key', fake as unknown as SupabaseClient), calls, removed, uploaded };
  }

  it('maps the rows and the refusals', async () => {
    const { api, calls } = client({
      admin_companies: {
        data: [
          {
            organizer_id: 'o1',
            name: 'Bar',
            contact_name: null,
            email: 'a@bar.de',
            phone: null,
            address: 'Weg 1',
            verification_status: 'pending',
            created_at: '2026-11-27T10:00:00Z',
            events: 2,
            upcoming_events: 1,
          },
        ],
        error: null,
      },
      admin_numbers: { data: { people: 6, companies_pending: '2' }, error: null },
      admin_reports: { data: null, error: { code: '42501', message: 'not allowed' } },
      admin_set_report_status: { data: null, error: { code: '23505', message: 'duplicate' } },
    });
    expect(await api.admin.companies()).toEqual([
      {
        organizerId: 'o1',
        name: 'Bar',
        contactName: undefined,
        email: 'a@bar.de',
        phone: undefined,
        address: 'Weg 1',
        status: 'pending',
        createdAt: '2026-11-27T10:00:00Z',
        events: 2,
        upcomingEvents: 1,
      },
    ]);
    expect(await api.admin.numbers()).toMatchObject({ people: 6, companiesPending: 2, waitlist: 0 });
    await expect(api.admin.reports(true)).rejects.toThrow(ADMIN_ONLY);
    await expect(api.admin.setReportStatus('r1', 'open')).rejects.toThrow(REOPEN_TAKEN);
    await api.admin.setVerification('o1', 'verified');
    expect(calls).toContainEqual(['admin_set_verification', { p_organizer: 'o1', p_status: 'verified' }]);
    expect(calls).toContainEqual(['admin_reports', { p_open: true }]);
  });

  it('lists and adds organizers without an account', async () => {
    const { api, calls } = client({
      admin_team_organizers: {
        data: [
          { organizer_id: 't1', name: 'Sing Circle', email: null, phone: null, address: 'LEGAL', created_at: '2026-12-01T01:00:00Z', events: '2', upcoming_events: 1 },
          { organizer_id: 't2', name: 'Chorwerk', email: null, phone: null, address: null, logo_url: 'team/t2/logo-1.jpg', created_at: '2026-12-01T01:00:00Z', events: 0, upcoming_events: 0 },
        ],
        error: null,
      },
      admin_create_organizer: { data: null, error: { code: '23505', message: 'organizer exists' } },
    });
    expect(await api.admin.teamOrganizers()).toEqual([
      // Before migration 20261204010000 the rows have no logo_url.
      { organizerId: 't1', name: 'Sing Circle', email: undefined, phone: undefined, address: 'LEGAL', logo: null, createdAt: '2026-12-01T01:00:00.000Z', events: 2, upcomingEvents: 1 },
      {
        organizerId: 't2',
        name: 'Chorwerk',
        email: undefined,
        phone: undefined,
        address: undefined,
        logo: 'https://abc.supabase.co/storage/v1/object/public/logos/team/t2/logo-1.jpg',
        createdAt: '2026-12-01T01:00:00.000Z',
        events: 0,
        upcomingEvents: 0,
      },
    ]);
    await expect(api.admin.createOrganizer({ name: 'Sing Circle', email: 'a@b.de' })).rejects.toThrow(ORGANIZER_EXISTS);
    expect(calls).toContainEqual(['admin_create_organizer', { p_name: 'Sing Circle', p_email: 'a@b.de', p_phone: null, p_address: null }]);
  });

  it('corrects an organizer without an account', async () => {
    const { api, calls } = client({});
    await api.admin.updateOrganizer('t1', { name: 'Sing Circle', address: 'LEGAL' });
    expect(calls).toContainEqual(['admin_update_organizer', { p_organizer: 't1', p_name: 'Sing Circle', p_email: null, p_phone: null, p_address: 'LEGAL' }]);
    const taken = client({ admin_update_organizer: { data: null, error: { code: '23505', message: 'organizer exists' } } });
    await expect(taken.api.admin.updateOrganizer('t1', { name: 'Chorwerk' })).rejects.toThrow(ORGANIZER_NAME_TAKEN);
  });

  it('hands an organizer over to its company account', async () => {
    const { api, calls } = client({
      admin_team_organizers: {
        data: [
          {
            organizer_id: 't1',
            name: 'Sing Circle',
            email: 'hello@singcircle.de',
            phone: null,
            address: null,
            logo_url: null,
            created_at: '2026-12-01T01:00:00Z',
            events: 1,
            upcoming_events: 1,
            account_organizer_id: 'o9',
            account_name: 'Sing Circle München',
            account_email: 'hello@singcircle.de',
          },
        ],
        error: null,
      },
    });
    expect((await api.admin.teamOrganizers())[0].account).toEqual({ organizerId: 'o9', name: 'Sing Circle München', email: 'hello@singcircle.de' });
    await api.admin.handOverOrganizer('t1', ' Hello@SingCircle.de ');
    expect(calls).toContainEqual(['admin_hand_over_organizer', { p_organizer: 't1', p_email: 'hello@singcircle.de' }]);
    const missing = client({ admin_hand_over_organizer: { data: null, error: { code: 'P0002', message: 'no company account' } } });
    await expect(missing.api.admin.handOverOrganizer('t1', 'x@y.de')).rejects.toThrow(NO_COMPANY_ACCOUNT);
    const refused = client({ admin_hand_over_organizer: { data: null, error: { code: '42501', message: 'not a team organizer' } } });
    await expect(refused.api.admin.handOverOrganizer('n-club', 'x@y.de')).rejects.toThrow(ADMIN_ONLY);
  });

  it('sets the logo of an organizer without an account in the team folder', async () => {
    const { api, calls, removed, uploaded } = client({ admin_set_organizer_logo: { data: 'team/t1/logo-old.jpg', error: null } });
    const logo = await api.admin.setOrganizerLogo('t1', { uri: 'x', data: 'AAAA' });
    expect(uploaded).toHaveLength(1);
    const [[bucket, path]] = uploaded;
    expect(bucket).toBe('logos');
    expect(path).toMatch(/^team\/t1\/logo-[a-z0-9]+-[a-z0-9]{6}\.jpg$/);
    expect(calls).toContainEqual(['admin_set_organizer_logo', { p_organizer: 't1', p_path: path }]);
    expect(removed).toEqual([['logos', ['team/t1/logo-old.jpg']]]);
    expect(logo).toBe(`https://abc.supabase.co/storage/v1/object/public/logos/${path}`);

    // Refused: the uploaded file goes again; removing sends null and uploads nothing.
    const refused = client({ admin_set_organizer_logo: { data: null, error: { code: '42501', message: 'not a team organizer' } } });
    await expect(refused.api.admin.setOrganizerLogo('n-club', { uri: 'x', data: 'AAAA' })).rejects.toThrow(ADMIN_ONLY);
    expect(refused.removed).toEqual([['logos', [refused.uploaded[0][1]]]]);
    const cleared = client({ admin_set_organizer_logo: { data: 'u9/logo-company.jpg', error: null } });
    expect(await cleared.api.admin.setOrganizerLogo('t1', null)).toBeNull();
    expect(cleared.uploaded).toEqual([]);
    expect(cleared.calls).toContainEqual(['admin_set_organizer_logo', { p_organizer: 't1', p_path: null }]);
    // Only files in the team folder are deleted.
    expect(cleared.removed).toEqual([]);
  });

  it('removes the files of a taken-down event', async () => {
    const { api, calls, removed } = client({
      admin_remove_event: { data: ['u1/cover.jpg', 'https://example.com/x.jpg', 'u1/feed.mp4'], error: null },
      admin_reports: {
        data: [{ id: 'r1', target_type: 'event', target_id: 'e1', target_name: 'Fake', target_gone: true, reason: 'scam', details: null, status: 'resolved', reporter_name: null, reporter_email: null, created_at: 'x', updated_at: 'x' }],
        error: null,
      },
    });
    await api.admin.removeEvent('e1');
    expect(calls).toContainEqual(['admin_remove_event', { p_event: 'e1' }]);
    // Only uploaded files; a remote link is not ours to delete.
    expect(removed).toEqual([['event-media', ['u1/cover.jpg', 'u1/feed.mp4']]]);
    expect((await api.admin.reports(false))[0]).toMatchObject({ targetName: 'Fake', targetGone: true });
  });

  /** A client for "Konto löschen": every bucket holds the given files of u1. */
  function deletingClient(answers: Record<string, Answer>, files: Record<string, string[]>) {
    const calls: string[] = [];
    const removed: [string, string[]][] = [];
    const fake = {
      rpc: async (name: string) => {
        calls.push(name);
        return answers[name] ?? { data: null, error: null };
      },
      auth: {
        getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'asylbekbug@gmail.com' } } }, error: null }),
        signOut: async () => ({ error: null }),
      },
      storage: {
        from: (bucket: string) => ({
          list: async () => ({ data: (files[bucket] ?? []).map((name) => ({ id: name, name })), error: null }),
          remove: async (paths: string[]) => {
            removed.push([bucket, paths]);
            return { data: [], error: null };
          },
        }),
      },
    };
    return { api: createSupabaseBackend('https://abc.supabase.co', 'key', fake as unknown as SupabaseClient), calls, removed };
  }

  it("keeps the photos of the team's organizer events when a member deletes the account", async () => {
    const { api, calls, removed } = deletingClient(
      { prepare_account_deletion: { data: ['u1/cover-team.jpg', { url: 'u1/feed-team.mp4' }], error: null } },
      { 'event-media': ['cover-team.jpg', 'cover-own.jpg', 'feed-team.mp4'], avatars: ['me.jpg'] },
    );
    await api.auth.deleteAccount();
    expect(calls).toEqual(['prepare_account_deletion', 'delete_my_account']);
    expect(removed).toEqual([
      ['event-media', ['u1/cover-own.jpg']],
      ['avatars', ['u1/me.jpg']],
    ]);
  });

  it('still deletes the account on a database without the hand-over yet', async () => {
    const missing = { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } };
    const { api, calls, removed } = deletingClient({ prepare_account_deletion: missing }, { avatars: ['me.jpg'] });
    await api.auth.deleteAccount();
    expect(calls).toEqual(['prepare_account_deletion', 'delete_my_account']);
    expect(removed).toEqual([['avatars', ['u1/me.jpg']]]);
  });

  it('refuses the last team member before any file is removed', async () => {
    const refused = { data: null, error: { code: '55000', message: 'last team member with organizer events' } };
    const { api, calls, removed } = deletingClient({ prepare_account_deletion: refused }, { 'event-media': ['cover-team.jpg'] });
    await expect(api.auth.deleteAccount()).rejects.toThrow(LAST_TEAM_MEMBER);
    expect(calls).toEqual(['prepare_account_deletion']);
    expect(removed).toEqual([]);
  });
});

describe('the owner e-mails point to Verwaltung', () => {
  const deps = { to: ['o@x.de'], appUrl: 'https://hyveup.de', dashboardUrl: 'https://supabase.com/dashboard' };
  it('links the screen in the report and company e-mails', () => {
    const report = reportMail(
      { id: 'r1', target_type: 'event', target_id: 'e1', target_name: 'X', reason: 'scam', details: null, reporter_name: null, reporter_email: null, created_at: '2026-11-28T00:00:00Z' },
      deps,
    );
    const company = companyMail(
      { organizer_id: 'o1', name: 'Bar', phone: null, address: null, email: 'a@bar.de', contact_name: null, created_at: '2026-11-28T00:00:00Z' },
      deps,
    );
    for (const mail of [report, company]) {
      expect(mail.text).toContain('https://hyveup.de/verwaltung');
      expect(mail.html).toContain('href="https://hyveup.de/verwaltung"');
    }
  });
});
