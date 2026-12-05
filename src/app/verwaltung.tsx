import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import * as Clipboard from 'expo-clipboard';

import { api, messageOf, type AdminBetaWeek, type AdminFunnelStep, type AdminCompany, type AdminNumbers, type AdminPartnerWeek, type AdminReport, type AdminTeamOrganizer, type NewTeamOrganizer, type ReportStatus, type VerificationStatus } from '@/api';
import { LoadError } from '@/components/LoadError';
import { OrgAvatar } from '@/components/Organizer';
import { usePhotoPicker } from '@/components/PhotoPicker';
import { Text } from '@/components/Text';
import { BackButton, Button, Chip, TextField } from '@/components/ui';
import {
  ADMIN_ONLY,
  berlinDateTime,
  betaWeekRows,
  mailto,
  numberRows,
  overdue,
  reasonLabel,
  reportAnswer,
  reportStatusLabels,
  teamOrganizerInput,
  verificationLabels,
} from '@/lib/admin';
import { photoSource } from '@/api/photo';
import { company as hyveup } from '@/content/legal';
import { funnelRows } from '@/lib/funnel';
import { eventWhen, partnerLines, partnerMail, partnerShort, quietTwoWeeks, sortPartners, weekLabel, welcomeMail, whatsappLink } from '@/lib/partners';
import { useApp } from '@/store/app';
import { colors, fonts, radius } from '@/theme';

type Tab = 'companies' | 'organizers' | 'reports' | 'partners' | 'numbers';

type Loaded<T> = { data?: T; error?: string };

/** Loads `load()` again whenever `key` changes; `data` stays while reloading. */
function useLoad<T>(load: () => Promise<T>, key: string): Loaded<T> & { loading: boolean } {
  const [state, setState] = useState<Loaded<T> & { key?: string }>({});
  useEffect(() => {
    let active = true;
    load().then(
      (data) => active && setState({ data, key }),
      (e: unknown) => active && setState((s) => ({ data: s.data, error: messageOf(e), key })),
    );
    return () => {
      active = false;
    };
    // `load` is a new function on every render; `key` says when to load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { data: state.data, error: state.key === key ? state.error : undefined, loading: state.key !== key };
}

/**
 * "Verwaltung" (Profil, only for the hyve up team): new companies to verify, reports to decide and
 * the week's numbers, so nobody has to open the Supabase Table Editor for the daily work.
 */
export default function VerwaltungScreen() {
  const admin = useApp((s) => !!s.profile?.admin);
  const [tab, setTab] = useState<Tab>('companies');
  const [openReports, setOpenReports] = useState(true);
  const [weeksBack, setWeeksBack] = useState(1);
  const [funnelDays, setFunnelDays] = useState(7);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = () => setVersion((v) => v + 1);

  const numbers = useLoad(() => (admin ? api.admin.numbers() : Promise.reject(new Error(ADMIN_ONLY))), `n${version}${admin}`);
  const companies = useLoad(() => (admin ? api.admin.companies() : Promise.resolve([])), `c${version}${admin}`);
  const partners = useLoad(
    () => (admin && tab === 'partners' ? api.admin.partnerNumbers(weeksBack).then(sortPartners) : Promise.resolve([])),
    `p${version}${weeksBack}${admin}${tab === 'partners'}`,
  );
  const beta = useLoad(
    () => (admin && tab === 'numbers' ? api.admin.betaWeeks(6) : Promise.resolve([])),
    `b${version}${admin}${tab === 'numbers'}`,
  );
  const funnel = useLoad(
    () => (admin && tab === 'numbers' ? api.admin.funnel(funnelDays) : Promise.resolve([])),
    `f${version}${funnelDays}${admin}${tab === 'numbers'}`,
  );
  const teamOrganizers = useLoad(
    () => (admin && tab === 'organizers' ? api.admin.teamOrganizers() : Promise.resolve([])),
    `o${version}${admin}${tab === 'organizers'}`,
  );
  const reports = useLoad(() => (admin ? api.admin.reports(openReports) : Promise.resolve([])), `r${version}${openReports}${admin}`);

  const act = (id: string, action: () => Promise<void>) => {
    setBusy(id);
    setError(null);
    action()
      .then(reload, (e: unknown) => setError(messageOf(e)))
      .finally(() => setBusy(null));
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/profil'));

  if (!admin) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.top}>
          <BackButton onPress={back} />
        </View>
        <View style={styles.content}>
          <Text style={styles.title} role="heading">
            Verwaltung
          </Text>
          <Text style={styles.muted}>{ADMIN_ONLY}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const pending = numbers.data?.companiesPending ?? companies.data?.filter((c) => c.status === 'pending').length ?? 0;
  const openCount = numbers.data?.reportsOpen ?? 0;

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <BackButton onPress={back} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} role="heading">
          Verwaltung
        </Text>
        <Text style={styles.muted}>Nur für das hyve up Team sichtbar: neue Unternehmen prüfen, Events für Veranstalter ohne Konto eintragen, Meldungen entscheiden, Partnern ihre Woche schicken, Zahlen ansehen.</Text>

        <View style={styles.tabs}>
          <Chip label={pending ? `Unternehmen (${pending})` : 'Unternehmen'} active={tab === 'companies'} onPress={() => setTab('companies')} />
          <Chip label="Veranstalter" active={tab === 'organizers'} onPress={() => setTab('organizers')} />
          <Chip label={openCount ? `Meldungen (${openCount})` : 'Meldungen'} active={tab === 'reports'} onPress={() => setTab('reports')} />
          <Chip label="Partner" active={tab === 'partners'} onPress={() => setTab('partners')} />
          <Chip label="Zahlen" active={tab === 'numbers'} onPress={() => setTab('numbers')} />
        </View>

        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        {tab === 'companies' ? (
          <State loaded={companies} title="Unternehmen konnten nicht geladen werden." onRetry={reload} empty="Noch keine Unternehmenskonten.">
            {(list: AdminCompany[]) =>
              list.map((c) => (
                <CompanyCard
                  key={c.organizerId}
                  company={c}
                  busy={busy === c.organizerId}
                  version={version}
                  onStatus={(status) => act(c.organizerId, () => api.admin.setVerification(c.organizerId, status))}
                />
              ))
            }
          </State>
        ) : null}

        {tab === 'organizers' ? (
          <>
            <Text style={styles.hint}>
              Veranstalter ohne eigenes Konto, die uns erlaubt haben, ihre Events zu posten (das Angebot: 3 Jahre kostenlos). Wir tragen
              die Events aus ihrer Website oder ihrem Instagram ein; sie erscheinen unter dem Namen des Veranstalters mit Haken. Angaben, Logo
              und Events eines Veranstalters ändert jeder im Team (das Logo: Kreis antippen, am besten ein quadratisches Bild). Registriert sich ein
              Veranstalter später als Unternehmen, übergeben wir ihm Profil und Events („An Konto übergeben“).
            </Text>
            <NewOrganizer onCreated={(id) => router.push({ pathname: '/verwaltung-event/[id]', params: { id } })} />
            <State loaded={teamOrganizers} title="Veranstalter konnten nicht geladen werden." onRetry={reload} empty="Noch keine Veranstalter ohne Konto.">
              {(list: AdminTeamOrganizer[]) => list.map((o) => <TeamOrganizerCard key={o.organizerId} organizer={o} onChanged={reload} />)}
            </State>
          </>
        ) : null}

        {tab === 'reports' ? (
          <>
            <View style={styles.tabs}>
              <Chip tone="outline" label="Offen" active={openReports} onPress={() => setOpenReports(true)} />
              <Chip tone="outline" label="Entschieden" active={!openReports} onPress={() => setOpenReports(false)} />
            </View>
            <Text style={styles.hint}>
              Bitte innerhalb von 24 Stunden entscheiden (Nutzungsbedingungen Abschnitt 7). „Event löschen“: Das Event verstößt gegen die
              Regeln und wird mit Fotos, Deal und Vouchern gelöscht; alle offenen Meldungen dazu gelten dann als entfernt. Bei
              Veranstaltern „Entfernt“, sobald die Inhalte geändert oder entfernt sind. „Bleibt online“: kein Verstoß. Danach die meldende
              Person informieren.
            </Text>
            <State
              loaded={reports}
              title="Meldungen konnten nicht geladen werden."
              onRetry={reload}
              empty={openReports ? 'Keine offenen Meldungen.' : 'Noch keine entschiedenen Meldungen.'}>
              {(list: AdminReport[]) =>
                list.map((r) => (
                  <ReportCard
                    key={r.id}
                    report={r}
                    busy={busy === r.id}
                    onStatus={(status) => act(r.id, () => api.admin.setReportStatus(r.id, status))}
                    onRemoveEvent={() =>
                      act(r.id, async () => {
                        await api.admin.removeEvent(r.targetId);
                        // Gone from the map and lists right away, not only after the next refresh.
                        useApp.setState((s) => ({ events: s.events.filter((e) => e.id !== r.targetId) }));
                      })
                    }
                  />
                ))
              }
            </State>
          </>
        ) : null}

        {tab === 'partners' ? (
          <>
            <View style={styles.tabs}>
              <Chip tone="outline" label="Letzte Woche" active={weeksBack === 1} onPress={() => setWeeksBack(1)} />
              <Chip tone="outline" label="Diese Woche" active={weeksBack === 0} onPress={() => setWeeksBack(0)} />
            </View>
            <Text style={styles.hint}>
              Die Montagsmail an jedes Unternehmen: echte Zahlen, nie aufgerundet. „E-Mail schreiben“ öffnet sie fertig im Mailprogramm (am besten von partner@hyveup.de senden);
              einen eigenen Satz dazu (was gut lief, ein Vorschlag) dort ergänzen. Nach zwei Wochen ohne „gemerkt“ und Voucher steht
              ein Vorschlag statt der Nullen in der Mail.
            </Text>
            <State loaded={partners} title="Zahlen konnten nicht geladen werden." onRetry={reload} empty="Noch keine Unternehmenskonten.">
              {(list: AdminPartnerWeek[]) =>
                list.map((p) => <PartnerCard key={p.organizerId} partner={p} running={weeksBack === 0} />)
              }
            </State>
          </>
        ) : null}

        {tab === 'numbers' ? (
          <State loaded={numbers} title="Zahlen konnten nicht geladen werden." onRetry={reload}>
            {(n: AdminNumbers) => (
              <View style={styles.card}>
                {numberRows(n).map((row) => (
                  <View key={row.label} style={styles.numberRow}>
                    <Text style={styles.line}>{row.label}</Text>
                    <Text style={styles.number}>{row.value}</Text>
                  </View>
                ))}
                <Text style={styles.small}>In Klammern: neu in den letzten 7 Tagen. Nur Zahlen, nie wer.</Text>
              </View>
            )}
          </State>
        ) : null}

        {tab === 'numbers' ? (
          <>
            <Text style={styles.sectionTitle} role="heading" aria-level={2}>
              Wege durch die App
            </Text>
            <Text style={styles.hint}>
              Wie viele Besuche jeden Schritt erreicht haben (je Besuch einmal gezählt, ohne das Team), in Klammern der Anteil der
              geöffneten Apps. Anonym: nie wer, nichts auf dem Gerät gespeichert.
            </Text>
            <View style={styles.tabs}>
              <Chip label="7 Tage" active={funnelDays === 7} onPress={() => setFunnelDays(7)} />
              <Chip label="30 Tage" active={funnelDays === 30} onPress={() => setFunnelDays(30)} />
            </View>
            <State loaded={funnel} title="Wege durch die App konnten nicht geladen werden." onRetry={reload}>
              {(steps: AdminFunnelStep[]) => (
                <View style={styles.card}>
                  {funnelRows(steps).map((row) => (
                    <View key={row.label} style={styles.numberRow}>
                      <Text style={styles.line}>{row.label}</Text>
                      <Text style={styles.number}>{row.value}</Text>
                    </View>
                  ))}
                  <Text style={styles.small}>
                    Davon im Web: {(steps.find((x) => x.step === 'app_open')?.web ?? 0).toLocaleString('de-DE')} von{' '}
                    {(steps.find((x) => x.step === 'app_open')?.visits ?? 0).toLocaleString('de-DE')} geöffneten Apps.
                  </Text>
                </View>
              )}
            </State>
          </>
        ) : null}

        {tab === 'numbers' ? (
          <>
            <Text style={styles.sectionTitle} role="heading" aria-level={2}>
              Beta-Wochen
            </Text>
            <Text style={styles.hint}>
              Montag bis Sonntag, neueste zuerst, ohne die Konten des Teams. „Aktiv“: hat ein Event gemerkt oder einen Voucher
              gesichert. Ziele bis 5. Februar: 20 Veranstalter, 80+ Events im Monat, 50 Voucher.
            </Text>
            <State loaded={beta} title="Beta-Wochen konnten nicht geladen werden." onRetry={reload}>
              {(weeks: AdminBetaWeek[]) =>
                weeks.map((w, i) => (
                  <View key={w.weekFrom} style={styles.card}>
                    <Text style={styles.cardTitle}>
                      Woche {weekLabel(w.weekFrom, w.weekTo)}
                      {i === 0 ? ' (läuft noch)' : ''}
                    </Text>
                    {betaWeekRows(w).map((row) => (
                      <View key={row.label} style={styles.numberRow}>
                        <Text style={styles.line}>{row.label}</Text>
                        <Text style={styles.number}>{row.value}</Text>
                      </View>
                    ))}
                  </View>
                ))
              }
            </State>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function State<T>({
  loaded,
  title,
  onRetry,
  empty,
  children,
}: {
  loaded: Loaded<T> & { loading: boolean };
  title: string;
  onRetry: () => void;
  empty?: string;
  children: (data: T) => ReactNode;
}) {
  if (loaded.error && !loaded.loading) return <LoadError title={title} text={loaded.error} onRetry={onRetry} style={{ marginTop: 32 }} />;
  if (loaded.data === undefined) return <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />;
  if (empty && Array.isArray(loaded.data) && !loaded.data.length) return <Text style={[styles.muted, { marginTop: 24 }]}>{empty}</Text>;
  return <View style={{ gap: 12, opacity: loaded.loading ? 0.6 : 1 }}>{children(loaded.data)}</View>;
}

const pillColors: Record<VerificationStatus | ReportStatus, { bg: string; fg: string }> = {
  pending: { bg: colors.primarySoft, fg: colors.primary },
  open: { bg: colors.primarySoft, fg: colors.primary },
  verified: { bg: colors.primary, fg: colors.white },
  resolved: { bg: colors.primary, fg: colors.white },
  rejected: { bg: colors.chip, fg: colors.text },
};

function Pill({ status, label }: { status: VerificationStatus | ReportStatus; label: string }) {
  const c = pillColors[status];
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <Text style={[styles.pillText, { color: c.fg }]}>{label}</Text>
    </View>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Text style={styles.link} role="link" onPress={onPress}>
      {label}
    </Text>
  );
}

const open = (url: string) => Linking.openURL(url).catch(() => {});

function CompanyCard({
  company: c,
  busy,
  version,
  onStatus,
}: {
  company: AdminCompany;
  busy: boolean;
  version: number;
  onStatus: (status: VerificationStatus) => void;
}) {
  return (
    <View style={styles.card} testID={`company-${c.organizerId}`}>
      <CompanyDetails company={c} busy={busy} onStatus={onStatus} />
      {c.events > 0 && c.email && c.status !== 'rejected' ? <WelcomeLink company={c} version={version} /> : null}
      <Link label="Profil ansehen" onPress={() => router.push({ pathname: '/organizer/[id]', params: { id: c.organizerId } })} />
    </View>
  );
}

/**
 * The welcome mail (outreach kit §G with the door note §H), loaded with the card so the mail program
 * opens straight from the tap (browsers block windows opened after a wait).
 */
function WelcomeLink({ company: c, version }: { company: AdminCompany; version: number }) {
  const welcome = useLoad(() => api.admin.welcome(c.organizerId), `${c.organizerId}:${c.status}:${c.events}:${version}`);
  if (welcome.error) return <Text style={styles.small}>Willkommens-Mail: {welcome.error}</Text>;
  const w = welcome.data;
  if (!w) return null;
  const write = () => {
    const { subject, body } = welcomeMail(c, w, hyveup.phone);
    void open(mailto(c.email!, subject, body));
  };
  return (
    <View style={styles.welcome}>
      <Text style={styles.small}>
        Willkommens-Mail zu „{w.title}“, {eventWhen(w.date, w.start)}
        {w.dealCode ? ', mit Hinweis für die Tür' : ''}
      </Text>
      <Button compact variant="outline" title="Willkommens-Mail schreiben" disabled={welcome.loading} onPress={write} />
    </View>
  );
}

function CompanyDetails({ company: c, busy, onStatus }: { company: AdminCompany; busy: boolean; onStatus: (status: VerificationStatus) => void }) {
  return (
    <>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {c.name}
        </Text>
        <Pill status={c.status} label={verificationLabels[c.status]} />
      </View>
      {c.contactName ? <Text style={styles.line}>{c.contactName}</Text> : null}
      {c.email ? <Link label={c.email} onPress={() => open(`mailto:${c.email}`)} /> : null}
      {c.phone ? <Link label={c.phone} onPress={() => open(`tel:${c.phone!.replace(/[^\d+]/g, '')}`)} /> : null}
      {c.address ? <Text style={styles.line}>{c.address}</Text> : null}
      <Text style={styles.small}>
        Registriert am {berlinDateTime(c.createdAt)} Uhr · {c.events === 1 ? '1 Event' : `${c.events} Events`}
        {c.events ? `, ${c.upcomingEvents} kommend` : ''}
      </Text>
      <View style={styles.actions}>
        {c.status !== 'verified' ? <Button compact title="Verifizieren" loading={busy} onPress={() => onStatus('verified')} /> : null}
        {c.status === 'pending' ? <Button compact variant="outline" title="Ablehnen" disabled={busy} onPress={() => onStatus('rejected')} /> : null}
        {c.status !== 'pending' ? (
          <Button compact variant="outline" title={c.status === 'verified' ? 'Haken entfernen' : 'Wieder prüfen'} disabled={busy} onPress={() => onStatus('pending')} />
        ) : null}
      </View>
    </>
  );
}

type OrganizerFields = { name: string; email: string; address: string };

/**
 * Name (required), e-mail and address (both optional) of an organizer without an account: for
 * "Veranstalter anlegen" and for "Angaben ändern" on its card.
 */
function OrganizerForm({
  title,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  title: string;
  initial: OrganizerFields;
  submitLabel: string;
  onSubmit: (input: NewTeamOrganizer) => Promise<void>;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [email, setEmail] = useState(initial.email);
  const [address, setAddress] = useState(initial.address);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const input = teamOrganizerInput({ name, email, address });
    if ('error' in input) {
      setError(input.error);
      return;
    }
    setBusy(true);
    setError(null);
    onSubmit(input).then(
      () => {
        setBusy(false);
        setName(initial.name);
        setEmail(initial.email);
        setAddress(initial.address);
      },
      (e: unknown) => {
        setBusy(false);
        setError(messageOf(e));
      },
    );
  };
  return (
    <>
      <Text style={styles.cardTitle} role="heading" aria-level={2}>
        {title}
      </Text>
      <TextField label="Name" placeholder="z. B. Sing Circle" value={name} onChangeText={setName} maxLength={120} />
      <TextField
        label="E-Mail (optional)"
        placeholder="hello@beispiel.de"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={254}
      />
      <TextField label="Adresse (optional)" placeholder="Straße, München" value={address} onChangeText={setAddress} maxLength={200} />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button compact title={submitLabel} loading={busy} onPress={submit} />
        {onCancel ? <Button compact variant="outline" title="Abbrechen" disabled={busy} onPress={onCancel} /> : null}
      </View>
    </>
  );
}

function NewOrganizer({ onCreated }: { onCreated: (organizerId: string) => void }) {
  return (
    <View style={styles.card}>
      <OrganizerForm
        title="Veranstalter anlegen"
        initial={{ name: '', email: '', address: '' }}
        submitLabel="Anlegen und Event eintragen"
        onSubmit={(input) => api.admin.createOrganizer(input).then(onCreated)}
      />
    </View>
  );
}

function TeamOrganizerCard({ organizer: o, onChanged }: { organizer: AdminTeamOrganizer; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [logo, setLogo] = useState(o.logo ?? null);
  const picker = usePhotoPicker({
    photo: logo,
    noun: 'Logo',
    size: 64,
    placeholder: <OrgAvatar name={o.name} size={64} label={`Logo ${o.name}`} />,
    onSave: async (photo) => {
      const next = await api.admin.setOrganizerLogo(o.organizerId, photo);
      setLogo(next);
      // Its pins, cards and profile show the new logo right away.
      const source = photoSource(next);
      useApp.setState((s) => ({
        events: s.events.map((e) => {
          if (e.organizer.id !== o.organizerId) return e;
          const { logo: _old, ...rest } = e.organizer;
          return { ...e, organizer: source ? { ...rest, logo: source } : rest };
        }),
      }));
    },
  });
  const save = async (input: NewTeamOrganizer) => {
    // The phone isn't on the form (only the database knows it today), so it stays as it is.
    await api.admin.updateOrganizer(o.organizerId, { ...input, ...(o.phone ? { phone: o.phone } : {}) });
    // The map and lists show the new name right away, not only after the next refresh.
    useApp.setState((s) => ({
      events: s.events.map((e) => (e.organizer.id === o.organizerId ? { ...e, organizer: { ...e.organizer, name: input.name } } : e)),
    }));
    setEditing(false);
    onChanged();
  };
  if (editing) {
    return (
      <View style={styles.card} testID={`team-organizer-${o.organizerId}`}>
        <OrganizerForm
          title={`„${o.name}“ ändern`}
          initial={{ name: o.name, email: o.email ?? '', address: o.address ?? '' }}
          submitLabel="Speichern"
          onSubmit={save}
          onCancel={() => setEditing(false)}
        />
      </View>
    );
  }
  return (
    <View style={styles.card} testID={`team-organizer-${o.organizerId}`}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {o.name}
        </Text>
        <Pill status="verified" label="Ohne Konto" />
      </View>
      <View style={styles.logoRow}>
        {picker.circle}
        {picker.footer}
      </View>
      {o.email ? <Link label={o.email} onPress={() => open(`mailto:${o.email}`)} /> : null}
      {o.address ? <Text style={styles.line}>{o.address}</Text> : null}
      <Text style={styles.small}>
        Angelegt am {berlinDateTime(o.createdAt)} Uhr · {o.events === 1 ? '1 Event' : `${o.events} Events`}
        {o.events ? `, ${o.upcomingEvents} kommend` : ''}
      </Text>
      {o.account ? (
        <View style={styles.notice}>
          <Text style={styles.line}>
            Hat jetzt ein eigenes Unternehmenskonto: {o.account.name} ({o.account.email}). Übergib den Veranstalter, damit er seine
            Events selbst verwaltet.
          </Text>
        </View>
      ) : null}
      <View style={styles.actions}>
        <Button compact title="Event eintragen" onPress={() => router.push({ pathname: '/verwaltung-event/[id]', params: { id: o.organizerId } })} />
        <Button compact variant="outline" title="Angaben ändern" onPress={() => setEditing(true)} />
      </View>
      <HandOver organizer={o} onDone={onChanged} />
      <Link label="Profil ansehen" onPress={() => router.push({ pathname: '/organizer/[id]', params: { id: o.organizerId } })} />
    </View>
  );
}

/**
 * "An Konto übergeben": hands the organizer over to its own company account (the one with its
 * e-mail address, or another address the team types), after one more question.
 */
function HandOver({ organizer: o, onDone }: { organizer: AdminTeamOrganizer; onDone: () => void }) {
  const [showing, setShowing] = useState(false);
  const [email, setEmail] = useState(o.account?.email ?? o.email ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const address = email.trim().toLowerCase();
  const submit = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError('Bitte gib die E-Mail-Adresse des Unternehmenskontos ein.');
      return;
    }
    setBusy(true);
    setError(null);
    api.admin.handOverOrganizer(o.organizerId, address).then(
      () => {
        setBusy(false);
        setShowing(false);
        // Pencil, names and checks on the map and lists follow the new owner.
        void useApp.getState().refreshEvents();
        onDone();
      },
      (e: unknown) => {
        setBusy(false);
        setError(messageOf(e));
      },
    );
  };
  if (!showing) {
    return o.account ? (
      <View style={styles.actions}>
        <Button compact title="An Konto übergeben" onPress={() => setShowing(true)} />
      </View>
    ) : (
      <Link label="An ein Unternehmenskonto übergeben" onPress={() => setShowing(true)} />
    );
  }
  return (
    <View style={styles.confirmBox}>
      <TextField
        label="E-Mail des Unternehmenskontos"
        placeholder="hello@beispiel.de"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={254}
      />
      <Text style={styles.line}>
        „{o.name}“ wirklich übergeben? Profil, Logo und alle Events gehören dann dem Unternehmen, mit Haken. Das Team kann die Events
        danach nicht mehr ändern. Das lässt sich hier nicht rückgängig machen.
      </Text>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button compact title="Übergeben" loading={busy} onPress={submit} />
        <Button compact variant="outline" title="Abbrechen" disabled={busy} onPress={() => setShowing(false)} />
      </View>
    </View>
  );
}

function PartnerCard({ partner: p, running }: { partner: AdminPartnerWeek; running: boolean }) {
  const [copied, setCopied] = useState(false);
  const quiet = quietTwoWeeks(p);
  const short = partnerShort(p);
  const whatsapp = whatsappLink(p.phone, short);
  const write = () => {
    const { subject, body } = partnerMail(p, running);
    void open(mailto(p.email!, subject, body));
  };
  const copy = () => {
    Clipboard.setStringAsync(short).then(
      () => setCopied(true),
      () => {},
    );
  };
  return (
    <View style={styles.card} testID={`partner-${p.organizerId}`}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {p.name}
        </Text>
        {p.status === 'pending' ? <Pill status="pending" label={verificationLabels.pending} /> : null}
      </View>
      <Text style={styles.small}>Woche {weekLabel(p.weekFrom, p.weekTo)}{running ? ' (läuft noch)' : ''}</Text>
      {partnerLines(p).map((line) => (
        <Text key={line} style={styles.line}>
          {line}
        </Text>
      ))}
      {quiet ? <Text style={styles.hint}>Zwei Wochen ohne „gemerkt“ und Voucher: lieber eine Änderung vorschlagen als die Nullen schicken.</Text> : null}
      <View style={styles.actions}>
        {p.email ? <Button compact title="E-Mail schreiben" onPress={write} /> : null}
        <Button compact variant="outline" title={copied ? 'Kurztext kopiert' : 'Kurztext kopieren'} onPress={copy} />
      </View>
      {whatsapp ? <Link label="Per WhatsApp schicken" onPress={() => open(whatsapp)} /> : null}
    </View>
  );
}

function ReportCard({
  report: r,
  busy,
  onStatus,
  onRemoveEvent,
}: {
  report: AdminReport;
  busy: boolean;
  onStatus: (status: ReportStatus) => void;
  onRemoveEvent: () => void;
}) {
  const late = overdue(r);
  const [confirming, setConfirming] = useState(false);
  // An open report on an event that still exists is decided by deleting the event.
  const removable = r.status === 'open' && r.target === 'event' && !r.targetGone;
  const answer = (kind: 'received' | 'resolved' | 'rejected') => {
    const { subject, body } = reportAnswer(r, kind);
    void open(mailto(r.reporterEmail!, subject, body));
  };
  const target = () =>
    r.target === 'event'
      ? router.push({ pathname: '/event/[id]', params: { id: r.targetId } })
      : router.push({ pathname: '/organizer/[id]', params: { id: r.targetId } });
  return (
    <View style={[styles.card, late && styles.cardLate]}>
      <View style={styles.cardHead}>
        <Text style={styles.kind}>
          {r.target === 'event' ? 'EVENT' : 'VERANSTALTER'} · {berlinDateTime(r.createdAt)}
        </Text>
        <Pill status={r.status} label={reportStatusLabels[r.status]} />
      </View>
      {r.targetGone ? (
        <Text style={styles.cardTitle} numberOfLines={2}>
          {r.targetName}
          {r.targetName !== '(gelöscht)' ? ' (gelöscht)' : ''}
        </Text>
      ) : (
        <Text style={[styles.cardTitle, styles.titleLink]} role="link" onPress={target} numberOfLines={2}>
          {r.targetName}
        </Text>
      )}
      {late ? <Text style={styles.error}>Seit über 24 Stunden offen</Text> : null}
      <Text style={styles.line}>{reasonLabel(r.reason)}</Text>
      {r.details ? <Text style={styles.details}>„{r.details}“</Text> : null}
      <Text style={styles.small}>
        Gemeldet von {r.reporterEmail ? `${r.reporterName ?? 'ohne Namen'} (${r.reporterEmail})` : 'einem inzwischen gelöschten Konto'}
      </Text>
      <View style={styles.actions}>
        {removable && confirming ? (
          <View style={styles.confirmBox}>
            <Text style={styles.line}>
              „{r.targetName}“ wirklich löschen? Fotos, Deal und gesicherte Voucher werden mit gelöscht. Das lässt sich nicht rückgängig
              machen.
            </Text>
            <View style={styles.actions}>
              <Button compact title="Endgültig löschen" loading={busy} style={styles.deleteButton} onPress={onRemoveEvent} />
              <Button compact variant="outline" title="Abbrechen" disabled={busy} onPress={() => setConfirming(false)} />
            </View>
          </View>
        ) : removable ? (
          <>
            <Button compact title="Event löschen" disabled={busy} onPress={() => setConfirming(true)} />
            <Button compact variant="outline" title="Bleibt online" disabled={busy} onPress={() => onStatus('rejected')} />
          </>
        ) : r.status === 'open' ? (
          <>
            <Button compact title="Entfernt" loading={busy} onPress={() => onStatus('resolved')} />
            <Button compact variant="outline" title="Bleibt online" disabled={busy} onPress={() => onStatus('rejected')} />
          </>
        ) : r.targetGone ? null : (
          <Button compact variant="outline" title="Wieder öffnen" disabled={busy} onPress={() => onStatus('open')} />
        )}
      </View>
      {r.reporterEmail ? (
        r.status === 'open' ? (
          <Link label="Eingang bestätigen (E-Mail)" onPress={() => answer('received')} />
        ) : (
          <Link label="Person informieren (E-Mail)" onPress={() => answer(r.status === 'resolved' ? 'resolved' : 'rejected')} />
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  top: { paddingHorizontal: 16, marginTop: 16 },
  content: { padding: 24, paddingBottom: 48, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  hint: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#D92D20' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 16, gap: 6, backgroundColor: colors.white },
  cardLate: { borderColor: '#D92D20' },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  cardTitle: { fontFamily: fonts.medium, fontSize: 16, color: colors.text, flexShrink: 1 },
  kind: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: colors.textMuted, flexShrink: 1 },
  line: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text, flexShrink: 1 },
  details: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text, fontStyle: 'italic' },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textMuted },
  link: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.primary, textDecorationLine: 'underline', alignSelf: 'flex-start' },
  titleLink: { color: colors.primary, textDecorationLine: 'underline' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  confirmBox: { gap: 4, flexBasis: '100%' },
  notice: { backgroundColor: colors.primarySoft, borderRadius: radius.sm, padding: 12, marginTop: 4 },
  welcome: { gap: 6, marginTop: 8, alignItems: 'flex-start' },
  deleteButton: { backgroundColor: '#D92D20' },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontFamily: fonts.semibold, fontSize: 12 },
  numberRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 4 },
  number: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text, flexShrink: 1, textAlign: 'right' },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.text, marginTop: 12 },
});
