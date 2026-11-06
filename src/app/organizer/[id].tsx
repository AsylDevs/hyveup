import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { LoadError } from '@/components/LoadError';
import { OrganizerProfile } from '@/components/Organizer';
import { ReportSheet } from '@/components/ReportSheet';
import { EyeOff } from '@/components/icons';
import { BackButton, Button } from '@/components/ui';
import { useApp, useOrganizer } from '@/store/app';
import { colors, fonts } from '@/theme';

/** Public organizer profile, opened from the organizer box on an event. */
export default function OrganizerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { organizer, events, error, retry } = useOrganizer(id);
  const [reportOpen, setReportOpen] = useState(false);
  const blocked = useApp((s) => !!id && !!s.blocked[id]);
  const setBlocked = useApp((s) => s.setBlocked);
  const own = useApp((s) => !!s.profile && (s.profile.organizerId === id || `user:${s.profile.id}` === id));
  const back = () => (router.canGoBack() ? router.back() : router.replace('/karte'));

  if (error) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <LoadError title="Veranstalter konnte nicht geladen werden." onRetry={retry} style={{ marginTop: 48 }} />
      </View>
    );
  }

  if (organizer === undefined) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
      </View>
    );
  }

  if (!organizer) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <Text style={styles.h2}>Veranstalter nicht gefunden.</Text>
      </View>
    );
  }

  if (blocked && !reportOpen) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <View style={styles.hiddenBox}>
          <EyeOff size={28} color={colors.textMuted} strokeWidth={1.8} />
          <Text style={[styles.h2, { textAlign: 'center' }]}>Du hast {organizer.name} blockiert.</Text>
          <Text style={styles.muted}>Du siehst keine Events mehr von diesem Veranstalter.</Text>
          <Button variant="outline" title="Blockierung aufheben" onPress={() => void setBlocked(organizer.id, false).catch(() => {})} style={{ alignSelf: 'stretch' }} />
        </View>
      </View>
    );
  }

  return (
    <>
      <OrganizerProfile
        organizer={organizer}
        events={events}
        onBack={back}
        onReport={own ? undefined : () => setReportOpen(true)}
        bottomSpace={insets.bottom + 32}
      />
      <ReportSheet
        target={{ kind: 'organizer', id: organizer.id, name: organizer.name, link: `https://hyveup.de/organizer/${organizer.id}` }}
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        onHidden={back}
      />
    </>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, paddingHorizontal: 16, gap: 24, backgroundColor: colors.white },
  h2: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.textMuted, textAlign: 'center' },
  hiddenBox: { marginTop: 48, alignItems: 'center', gap: 16, paddingHorizontal: 16 },
});
