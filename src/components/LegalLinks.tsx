import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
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
            onPress={() => open(link.page)}>
            {link.label}
          </Text>
        </Text>
      ))}
    </View>
  );
}

const open = (page: LegalPageId) => router.push({ pathname: '/info/[page]', params: { page } });

/**
 * Line under the button that creates the account: without it the Nutzungsbedingungen don't become
 * part of the contract (§ 305 Abs. 2 BGB). The Datenschutzerklärung is only pointed to, not
 * "accepted" (processing for the account rests on Art. 6 Abs. 1 lit. b DSGVO, not on consent).
 * `formal` uses "Sie" for the company sign-up.
 */
export function TermsNotice({ formal = false }: { formal?: boolean }) {
  const link = (page: LegalPageId, label: string) => (
    <Text style={styles.link} accessibilityRole="link" onPress={() => open(page)}>
      {label}
    </Text>
  );
  return (
    <Text style={[styles.text, styles.notice]}>
      {formal ? 'Mit der Registrierung akzeptieren Sie unsere ' : 'Mit der Registrierung akzeptierst du unsere '}
      {link('nutzungsbedingungen', 'Nutzungsbedingungen')}
      {formal ? '. Wie wir Ihre Daten verarbeiten, steht in der ' : '. Wie wir deine Daten verarbeiten, steht in der '}
      {link('datenschutz', 'Datenschutzerklärung')}.
    </Text>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 28 },
  text: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 18, color: colors.textMuted },
  link: { textDecorationLine: 'underline' },
  notice: { textAlign: 'center' },
});
