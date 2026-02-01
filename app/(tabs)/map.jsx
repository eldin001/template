import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingNavbar } from '@/components/navigation';
import { PickupsMap } from '@/components/map';
import { useTheme } from '@/contexts';
import { todayRoute, MILAN_CENTER } from '@/data/mock-pickups';

export default function MapScreen() {
  const [activeNav, setActiveNav] = useState('map');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const navItems = [
    {
      id: 'home',
      label: 'Ritiri',
      icon: 'cube',
      onPress: () => router.push('/'),
    },
    {
      id: 'map',
      label: 'Mappa',
      icon: 'map',
      onPress: () => setActiveNav('map'),
    },
    {
      id: 'profile',
      label: 'Account',
      icon: 'person.fill',
      onPress: () => router.push('/'),
    },
  ];

  const handleMarkerPress = (pickup) => {
    router.push(`/pickup/${pickup.id}`);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.mapWrapper, { paddingTop: insets.top + 8 }]}>
        <PickupsMap
          pickups={todayRoute.pickups}
          initialRegion={MILAN_CENTER}
          onMarkerPress={handleMarkerPress}
        />
      </View>

      <FloatingNavbar items={navItems} activeId={activeNav} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapWrapper: {
    flex: 1,
    padding: 16,
    paddingBottom: 100,
  },
});
