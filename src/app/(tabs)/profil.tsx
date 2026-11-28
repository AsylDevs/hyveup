import { router } from 'expo-router';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { maxFontScale, Text, useLargeText } from '@/components/Text';
import type { Organizer } from '@/api';
import { photoSource } from '@/api/photo';
import { OrgAvatar, OrganizerProfile } from '@/components/Organizer';
import { SignInPrompt } from '@/components/SignInPrompt';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { ChevronRight, MapPin, Pencil, Power } from '@/components/icons';
import { BackButton, HyveLogo } from '@/components/ui';
import { feedbackMailto } from '@/lib/feedback';
import { appVersion } from '@/lib/useErrorReporting';
import { useApp, useEventStats, useOrganizer, type Profile } from '@/store/app';
import { colors, fonts } from '@/theme';

/** "Profil" tab: the user profile, or the organizer profile for company accounts. */
export default function ProfilScreen() {
  const profile = useApp((s) => s.profile);
  if (profile?.type === 'company') return <CompanyProfile profile={profile} />;
  // Looking around without an account: say what an account is for.
  if (!profile) return <SignInPrompt tab="profile" />;
  return <UserProfile profile={profile} />;
}

function UserProfile({ profile }: { profile: Profile | null }) {
  const large = useLargeText();
  const name = profile?.firstName || 'Emma';
  const city = profile?.city || 'München';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + 24, flexGrow: 1 }}>
        <View style={styles.top}>
          <BackButton onPress={() => router.navigate('/karte')} />
          <Pressable accessibilityRole="button" accessibilityLabel="Profil bearbeiten" hitSlop={10} onPress={() => router.push('/profile-edit')}>
            <Pencil size={22} color={colors.text} strokeWidth={1.8} />
          </Pressable>
        </View>

        <View style={[styles.header, large && styles.wide]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Profilbild ändern" onPress={() => router.push('/profile-edit')}>
            <OrgAvatar name={[profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || name} logo={photoSource(profile?.photo)} size={106} label="Profilbild" />
          </Pressable>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={styles.name} numberOfLines={large ? 2 : 1}>
              {name}
            </Text>
            <View style={styles.city}>
              <MapPin size={16} color={colors.primary} />
              <Text style={styles.cityText}>{city}</Text>
            </View>
          </View>
        </View>

        <ProfileMenu style={{ marginTop: 72 }} saved mine={profile ? `user:${profile.id}` : undefined} />
      </ScrollView>
    </SafeAreaView>
  );
}

function CompanyProfile({ profile }: { profile: Profile }) {
  const { organizer: published, events, error, retry } = useOrganizer(profile.organizerId);
  const stats = useEventStats();
  // Contact details come from the profile (edited here); logo and verification from the organizer.
  const organizer: Organizer = {
    id: profile.organizerId ?? `user:${profile.id}`,
    name: profile.orgName || profile.firstName || 'Mein Unternehmen',
    phone: profile.phone,
    email: profile.email || undefined,
    address: profile.address,
    verified: published?.verified ?? false,
    // The profile has the logo as just changed; older saved profiles don't know it yet.
    logo: profile.photo !== undefined ? photoSource(profile.photo) : published?.logo,
  };
  return (
    <OrganizerProfile
      organizer={organizer}
      events={events}
      stats={stats}
      loading={!!profile.organizerId && published === undefined && !error}
      onRetry={error ? retry : undefined}
      onBack={() => router.navigate('/karte')}
      onEdit={() => router.push('/profile-edit')}
      onCopy={(e) => router.push({ pathname: '/event-copy/[id]', params: { id: e.id } })}
      canCopy={(e) => e.createdBy === profile.id}
      empty={{ text: 'Sie haben noch keine Events erstellt.', action: 'Event erstellen', onAction: () => router.navigate('/erstelle') }}
      footer={<ProfileMenu style={{ marginTop: 40 }} />}
      bottomSpace={TAB_BAR_SPACE + 24}
    />
  );
}

/** Verwaltung (the team only), Gespeichert & Voucher and Meine Events (people only), Feedback senden, Datenschutz, Impressum, Nutzungsbedingungen, Ausgeblendet & blockiert, Konto löschen, Logout and the "Let's hyve up!" footer. */
function ProfileMenu({ style, saved, mine }: { style?: StyleProp<ViewStyle>; saved?: boolean; mine?: string }) {
  const logout = useApp((s) => s.logout);
  const formal = useApp((s) => s.profile?.type === 'company');
  const large = useLargeText();
  const admin = useApp((s) => !!s.profile?.admin);
  return (
    <>
      <View style={[styles.list, large && styles.wide, style]}>
        {/* The hyve up team only: new companies, reports and numbers. */}
        {admin ? <Item label="Verwaltung" onPress={() => router.push('/verwaltung')} /> : null}
        {saved ? <Item label="Gespeichert & Voucher" onPress={() => router.push('/saved')} /> : null}
        {/* A person's own events (their organizer page) with the numbers and the copy button. */}
        {mine ? <Item label="Meine Events" onPress={() => router.push({ pathname: '/organizer/[id]', params: { id: mine } })} /> : null}
        <Item label="Feedback senden" onPress={() => Linking.openURL(feedbackMailto({ version: appVersion, platform: Platform.OS, company: formal })).catch(() => {})} />
        <Item label="Datenschutz" onPress={() => router.push({ pathname: '/info/[page]', params: { page: 'datenschutz' } })} />
        <Item label="Impressum" onPress={() => router.push({ pathname: '/info/[page]', params: { page: 'impressum' } })} />
        <Item
          label="Nutzungsbedingungen"
          onPress={() => router.push({ pathname: '/info/[page]', params: { page: 'nutzungsbedingungen' } })}
        />
        <Item label="Ausgeblendet & blockiert" onPress={() => router.push('/hidden')} />
        <Item label="Konto löschen" onPress={() => router.push('/account-delete')} />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            void logout();
            router.replace('/login');
          }}
          style={[styles.logout, large && styles.logoutWide]}>
          <Power size={20} color={colors.primary} strokeWidth={2} />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <HyveLogo size={56} color="#8A8A8A" />
        <Text style={styles.footerTitle}>Let’s hyve up!</Text>
        <Text style={styles.footerText}>Version {appVersion}{'\n'}Happy Hyves.</Text>
      </View>
    </>
  );
}

function Item({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.item}>
      <Text style={styles.itemText} maxFontSizeMultiplier={maxFontScale.heading}>
        {label}
      </Text>
      <ChevronRight size={22} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginTop: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 28, paddingHorizontal: 52, marginTop: 4 },
  name: { fontFamily: fonts.bold, fontSize: 32, color: colors.text },
  city: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cityText: { fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  list: { paddingHorizontal: 52 },
  // Large system text: long words like "Nutzungsbedingungen" need the room.
  wide: { paddingHorizontal: 30 },
  item: {
    minHeight: 66,
    paddingVertical: 8,
    gap: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  itemText: { fontFamily: fonts.medium, fontSize: 16, color: colors.text, flexShrink: 1 },
  logout: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, marginLeft: -30 },
  logoutWide: { marginLeft: -8 },
  logoutText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.primary },
  footer: { alignItems: 'center', marginTop: 'auto', paddingTop: 72, gap: 10 },
  footerTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  footerText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
});
