import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/ui';
import { colors, fonts } from '@/theme';

const pages: Record<string, { title: string; body: string }> = {
  datenschutz: {
    title: 'Datenschutz',
    body:
      'Platzhalter: Hier steht die Datenschutzerklärung von hyve up. Sie beschreibt, welche Daten wir erheben (z. B. Profil- und Standortdaten), wofür wir sie verwenden und welche Rechte du hast.\n\nBitte den finalen Text vor dem Launch von einer Rechtsberatung prüfen lassen.',
  },
  impressum: {
    title: 'Impressum',
    body: 'Platzhalter: Angaben gemäß § 5 DDG.\n\nhyve up\nMusterstraße 1\n80331 München\n\nKontakt: hello@hyveup.app',
  },
};

export default function InfoPage() {
  const { page } = useLocalSearchParams<{ page: string }>();
  const content = pages[page ?? ''] ?? pages.impressum;
  return (
    <SafeAreaView style={styles.root}>
      <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
        <BackButton onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 32 }}>
        <Text style={styles.title}>{content.title}</Text>
        <Text style={styles.body}>{content.body}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.text, marginBottom: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 24, color: colors.textMuted },
});
