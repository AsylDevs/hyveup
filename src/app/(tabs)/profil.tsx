import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronRight, MapPin, Pencil, Power } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TAB_BAR_SPACE } from '@/components/TabBar';
import { BackButton, HyveLogo } from '@/components/ui';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

/** "Profil" tab. */
export default function ProfilScreen() {
  const profile = useApp((s) => s.profile);
  const logout = useApp((s) => s.logout);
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

        <View style={styles.header}>
          {profile?.type === 'company' ? (
            <View style={[styles.avatar, styles.avatarCompany]}>
              <Text style={styles.avatarInitial}>{name.slice(0, 1)}</Text>
            </View>
          ) : (
            <Image source={require('../../../assets/images/events/avatar-emma.jpg')} style={styles.avatar} contentFit="cover" />
          )}
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <View style={styles.city}>
              <MapPin size={16} color={colors.primary} />
              <Text style={styles.cityText}>{city}</Text>
            </View>
          </View>
        </View>

        <View style={styles.list}>
          <Item label="Datenschutz" onPress={() => router.push({ pathname: '/info/[page]', params: { page: 'datenschutz' } })} />
          <Item label="Impressum" onPress={() => router.push({ pathname: '/info/[page]', params: { page: 'impressum' } })} />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              logout();
              router.replace('/login');
            }}
            style={styles.logout}>
            <Power size={20} color={colors.primary} strokeWidth={2} />
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <HyveLogo size={56} color="#8A8A8A" />
          <Text style={styles.footerTitle}>Let’s hyve up!</Text>
          <Text style={styles.footerText}>Version 1.0{'\n'}Happy Hyves.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Item({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.item}>
      <Text style={styles.itemText}>{label}</Text>
      <ChevronRight size={22} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginTop: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 28, paddingHorizontal: 52, marginTop: 4 },
  avatar: { width: 106, height: 106, borderRadius: 53 },
  avatarCompany: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: fonts.bold, fontSize: 40, color: colors.white },
  name: { fontFamily: fonts.bold, fontSize: 32, color: colors.text },
  city: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cityText: { fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  list: { marginTop: 72, paddingHorizontal: 52 },
  item: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  itemText: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  logout: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, marginLeft: -30 },
  logoutText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.primary },
  footer: { alignItems: 'center', marginTop: 'auto', paddingTop: 72, gap: 10 },
  footerTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  footerText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
});
