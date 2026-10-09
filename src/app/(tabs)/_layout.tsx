import { Tabs } from 'expo-router';

import { TabBar } from '@/components/TabBar';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="karte" options={{ title: 'Karte' }} />
      <Tabs.Screen name="entdecke" options={{ title: 'Entdecke' }} />
      <Tabs.Screen name="erstelle" options={{ title: 'Erstelle' }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil' }} />
    </Tabs>
  );
}
