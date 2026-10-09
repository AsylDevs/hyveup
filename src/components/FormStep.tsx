import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton, Button } from '@/components/ui';
import { colors, fonts } from '@/theme';

type Props = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
  cta: string;
  onSubmit: () => void;
  canSubmit?: boolean;
  footer?: ReactNode;
  showBack?: boolean;
  /** Center the copy vertically (used by the "Willkommen" and "Vielen Dank" screens). */
  centered?: boolean;
  hero?: ReactNode;
};

/** Shared layout for the registration and password-reset steps. */
export function FormStep({ title, subtitle, children, cta, onSubmit, canSubmit = true, footer, showBack = true, centered, hero }: Props) {
  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.top}>{showBack ? <BackButton onPress={() => router.back()} /> : <View style={{ height: 40 }} />}</View>
          <View style={[styles.copy, centered && styles.centered]}>
            {hero}
            <Text style={[styles.title, centered && { textAlign: 'center' }]}>{title}</Text>
            {subtitle ? <Text style={[styles.subtitle, centered && { textAlign: 'center' }]}>{subtitle}</Text> : null}
          </View>
          <View style={{ gap: 16, marginTop: 32 }}>{children}</View>
          <View style={{ flex: 1, minHeight: 24 }} />
          <Button title={cta} onPress={onSubmit} disabled={!canSubmit} />
          {footer ? <View style={{ marginTop: 16 }}>{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  scroll: { flexGrow: 1, paddingHorizontal: 32, paddingBottom: 32 },
  top: { marginTop: 16 },
  copy: { marginTop: 40, gap: 12 },
  centered: { alignItems: 'center', marginTop: 96 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.textMuted },
});
