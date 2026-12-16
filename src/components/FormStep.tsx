import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { messageOf } from '@/api';
import { ArrowBack, BackButton, Button } from '@/components/ui';
import { colors, fonts } from '@/theme';

type Props = {
  title: string;
  subtitle?: string;
  /** Glyph shown in the grey circle above the title (person, key, pin, building …). */
  icon?: ReactNode;
  /** Shown right under the icon circle (e.g. "Profilbild ändern" on the profile form). */
  iconFooter?: ReactNode;
  children?: ReactNode;
  /** Primary button under the fields. Leave out when the content has its own actions. */
  cta?: string;
  /** May be async: the button shows a spinner meanwhile, and a failure is shown under it. */
  onSubmit?: () => void | Promise<void>;
  canSubmit?: boolean;
  footer?: ReactNode;
  /** Round back button (sign-up), plain arrow (password reset, company sign-up) or none. */
  back?: 'button' | 'arrow' | 'none';
  /** Where "back" leads when there is no screen to go back to (a reload or a fresh start). Default: the start. */
  onBackWithoutHistory?: () => void;
  /** Centre the whole block vertically, as on the password screens. */
  centered?: boolean;
};

/**
 * Shared layout of the registration and password screens in the final Figma design:
 * back control, optional round icon badge, centred title, fields, and the button right below them.
 */
export function FormStep({ title, subtitle, icon, iconFooter, children, cta, onSubmit, canSubmit = true, footer, back = 'button', onBackWithoutHistory, centered }: Props) {
  const goBack = () => (router.canGoBack() ? router.back() : onBackWithoutHistory ? onBackWithoutHistory() : router.replace('/'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!onSubmit || busy) return;
    setError(null);
    setBusy(true);
    try {
      await onSubmit();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>
            {back === 'button' ? <BackButton onPress={goBack} /> : back === 'arrow' ? <ArrowBack onPress={goBack} /> : <View style={{ height: 40 }} />}
          </View>

          <View style={[styles.column, centered ? styles.centered : { marginTop: icon ? 36 : 120 }]}>
            {icon ? <View style={styles.badge}>{icon}</View> : null}
            {icon ? iconFooter : null}
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

            {children ? <View style={styles.fields}>{children}</View> : null}

            {cta ? (
              <Button title={cta} onPress={submit} disabled={!canSubmit} loading={busy} style={{ marginTop: children ? 24 : 40 }} />
            ) : null}
            {error ? (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
            {footer ? <View style={{ marginTop: 16 }}>{footer}</View> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  top: { marginTop: 16 },
  column: { width: '100%', maxWidth: 322, alignSelf: 'center', alignItems: 'stretch' },
  // Sits a little above the true centre, like the Figma frames.
  centered: { flex: 1, justifyContent: 'center', paddingBottom: 72 },
  badge: {
    alignSelf: 'center',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  title: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 38, color: colors.text, textAlign: 'center', letterSpacing: -0.3 },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 8,
  },
  fields: { gap: 24, marginTop: 36 },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#D92D20', textAlign: 'center', marginTop: 12 },
});
