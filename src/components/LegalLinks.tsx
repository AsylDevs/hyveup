import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import type { LegalPageId } from '@/content/legal';
import { colors, fonts } from '@/theme';

const links: { page: LegalPageId; label: string }[] = [
  { page: 'impressum', label: 'Impressum' },
  { page: 'datenschutz', label: 'Datenschutz' },
  { page: 'nutzungsbedingungen', label: 'Nutzungsbedingungen' },
];

/** Small footer with the legal pages, so they are reachable without an account (§ 5 DDG, Art. 13 DSGVO). */
export function LegalLinks() {
  return (
    <View style={styles.row} accessibilityRole="none">
      {links.map((link, i) => (
        <Text key={link.page} style={styles.text}>
          {i > 0 ? '  ·  ' : ''}
          <Text
            style={styles.link}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/info/[page]', params: { page: link.page } })}>
            {link.label}
          </Text>
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 28 },
  text: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 18, color: colors.textMuted },
  link: { textDecorationLine: 'underline' },
});
