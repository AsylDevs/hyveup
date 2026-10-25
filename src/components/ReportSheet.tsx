import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { messageOf, type ReportReason } from '@/api';
import { BottomSheet } from '@/components/BottomSheet';
import { Check, Flag } from '@/components/icons';
import { Button, TextField } from '@/components/ui';
import { company } from '@/content/legal';
import { REPORT_DETAILS_MAX, reportMailto, reportReasons } from '@/lib/reports';
import { useApp } from '@/store/app';
import { colors, fonts, radius } from '@/theme';

export type ReportTarget = { kind: 'event' | 'organizer'; id: string; name: string; link: string };

type Props = {
  target: ReportTarget;
  visible: boolean;
  onClose: () => void;
  /** Called after "Fertig" when the event was hidden or the organizer blocked (e.g. to leave the page). */
  onHidden?: () => void;
};

/**
 * "Melden" (App Store guideline 1.2, Art. 16 DSA): a reason, optional details, and hiding the event
 * or blocking the organizer for this person. Signed-out people send the report by e-mail.
 */
export function ReportSheet({ target, visible, onClose, onHidden }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {/* Remounted on every opening, so the form starts empty. */}
      {visible ? <ReportForm target={target} onClose={onClose} onHidden={onHidden} /> : null}
    </BottomSheet>
  );
}

function ReportForm({ target, onClose, onHidden }: Omit<Props, 'visible'>) {
  const signedIn = useApp((s) => !!s.profile);
  const report = useApp((s) => s.report);
  const setHidden = useApp((s) => s.setHidden);
  const setBlocked = useApp((s) => s.setBlocked);
  const { height } = useWindowDimensions();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [hide, setHide] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<'app' | 'mail' | null>(null);
  const isEvent = target.kind === 'event';

  const applyHide = () => {
    if (!hide) return;
    // Saved with the account; if that fails it stays visible, as before.
    void (isEvent ? setHidden(target.id, true) : setBlocked(target.id, true)).catch(() => {});
  };

  const send = async () => {
    if (!reason) return setError('Bitte wähle einen Grund.');
    setError(null);
    setBusy(true);
    try {
      await report({ target: target.kind, id: target.id, reason, details: details.trim() || undefined });
      setSent('app');
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const sendByMail = () => {
    Linking.openURL(reportMailto(company.email, target, reason ?? undefined, details)).catch(() => {});
    setSent('mail');
  };

  const finish = () => {
    applyHide();
    onClose();
    if (hide) onHidden?.();
  };

  if (sent) {
    return (
      <View style={styles.pad}>
        <View style={styles.doneIcon}>
          <Check size={32} color={colors.white} strokeWidth={2.4} />
        </View>
        <Text style={[styles.title, { textAlign: 'center' }]}>Danke für deine Meldung</Text>
        <Text style={[styles.muted, { textAlign: 'center' }]}>
          {sent === 'app'
            ? 'Wir sehen uns das an und schreiben dir per E-Mail, wie wir entschieden haben.'
            : `Schick die vorbereitete E-Mail an ${company.email} ab, dann sehen wir uns das an.`}
          {hide ? (isEvent ? ' Das Event zeigen wir dir nicht mehr an.' : ` Events von ${target.name} siehst du nicht mehr.`) : ''}
        </Text>
        <Button title="Fertig" onPress={finish} style={{ alignSelf: 'stretch', marginTop: 24 }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ maxHeight: height * 0.85 }} contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
        <View style={styles.headRow}>
          <Flag size={22} color={colors.primary} strokeWidth={2} />
          <Text style={styles.title}>{isEvent ? 'Event melden' : 'Veranstalter melden'}</Text>
        </View>
        <Text style={styles.muted}>Warum meldest du „{target.name}“?</Text>

        <View style={styles.reasons} accessibilityRole="radiogroup">
          {reportReasons.map((r) => {
            const active = r.id === reason;
            return (
              <Pressable
                key={r.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => {
                  setReason(r.id);
                  setError(null);
                }}
                style={({ pressed }) => [styles.reason, active && styles.reasonActive, pressed && { opacity: 0.85 }]}>
                <View style={[styles.radio, active && styles.radioActive]}>{active ? <View style={styles.radioDot} /> : null}</View>
                <Text style={styles.reasonText}>{r.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <TextField
          variant="filled"
          placeholder="Was ist das Problem? (optional)"
          value={details}
          onChangeText={setDetails}
          maxLength={REPORT_DETAILS_MAX}
          multilineHeight={96}
          accessibilityLabel="Details zur Meldung"
          containerStyle={{ marginTop: 16 }}
        />

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: hide }}
          onPress={() => setHide((h) => !h)}
          style={({ pressed }) => [styles.toggle, pressed && { opacity: 0.85 }]}>
          <View style={[styles.box, hide && styles.boxActive]}>{hide ? <Check size={14} color={colors.white} strokeWidth={3} /> : null}</View>
          <Text style={styles.toggleText}>
            {isEvent ? 'Event für mich ausblenden' : `${target.name} blockieren: du siehst keine Events mehr von diesem Veranstalter`}
          </Text>
        </Pressable>

        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        {signedIn ? (
          <Button title="Meldung senden" loading={busy} disabled={!reason} onPress={send} style={{ marginTop: 20 }} />
        ) : (
          <Button title="Per E-Mail melden" disabled={!reason} onPress={sendByMail} style={{ marginTop: 20 }} />
        )}
        <Button variant="ghost" title="Abbrechen" onPress={onClose} />
        <Text style={styles.note}>
          Wie wir mit Meldungen umgehen, steht in den Nutzungsbedingungen (Abschnitt 7).
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 24, paddingBottom: 8 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.textMuted, marginTop: 6 },
  reasons: { gap: 8, marginTop: 16 },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  reasonActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  reasonText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.text, flexShrink: 1 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.textSoft, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.textSoft, alignItems: 'center', justifyContent: 'center' },
  boxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  toggleText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text, flexShrink: 1 },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#D92D20', marginTop: 12 },
  note: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, color: colors.textMuted, textAlign: 'center', marginTop: 4 },
  doneIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
});
