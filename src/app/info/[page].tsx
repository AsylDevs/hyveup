import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { BackButton } from '@/components/ui';
import { legalPages, type LegalPageId } from '@/content/legal';
import { colors, fonts } from '@/theme';

/** Impressum, Datenschutz and Nutzungsbedingungen; the texts live in `src/content/legal.ts`. */
export default function InfoPage() {
  const { page } = useLocalSearchParams<{ page: string }>();
  const content = legalPages[(page ?? '') as LegalPageId] ?? legalPages.impressum;
  return (
    <SafeAreaView style={styles.root}>
      <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
        {/* Opened from a direct link (landing page, store listing) there is no history to go back to. */}
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      {/* focusable: keyboard users can scroll the text on the web (it has no links to tab to). */}
      <ScrollView focusable contentContainerStyle={{ padding: 32 }}>
        <Text style={styles.title} role="heading">
          {content.title}
        </Text>
        <Text style={styles.updated}>{content.updated}</Text>
        {content.sections.map((section, i) => (
          <View key={section.heading ?? i} style={styles.section}>
            {section.heading ? (
              <Text style={styles.heading} role="heading">
                {section.heading}
              </Text>
            ) : null}
            {section.paragraphs.map((p, j) => (
              <Text key={j} style={styles.body}>
                {p}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.text, marginBottom: 6 },
  updated: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginBottom: 20 },
  section: { marginBottom: 18, gap: 8 },
  heading: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 24, color: colors.textMuted },
});
