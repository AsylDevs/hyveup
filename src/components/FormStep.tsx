import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton, Button } from '@/components/ui';
import { colors, fonts } from '@/theme';

type Props = {
  title: string;
  subtitle?: string;
  /** Glyph shown in the grey circle above the title (person, key, pin …). */
  icon?: ReactNode;
  children?: ReactNode;
  /** Primary button under the fields. Leave out when the content has its own actions. */
  cta?: string;
  onSubmit?: () => void;
  canSubmit?: boolean;
  footer?: ReactNode;
  showBack?: boolean;
};

/**
 * Shared layout of the registration and password screens in the final Figma design:
 * back button, round icon badge, centred title, fields, and the button right below them.
 */
export function FormStep({ title, subtitle, icon, children, cta, onSubmit, canSubmit = true, footer, showBack = true }: Props) {
  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>{showBack ? <BackButton onPress={() => router.back()} /> : <View style={{ height: 40 }} />}</View>

          <View style={[styles.column, { marginTop: icon ? 36 : 120 }]}>
            {icon ? <View style={styles.badge}>{icon}</View> : null}
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

            <View style={styles.fields}>{children}</View>

            {cta ? <Button title={cta} onPress={onSubmit} disabled={!canSubmit} style={{ marginTop: 24 }} /> : null}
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
});
