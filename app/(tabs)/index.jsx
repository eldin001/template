import { useState } from 'react';
import { StyleSheet, View, Pressable, TextInput } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageContainer, GradientBackground } from '@/components/layout';
import { FloatingNavbar } from '@/components/navigation';
import { PickupCard, PickupDetailModal } from '@/components/pickups';
import { PickupsMap } from '@/components/map';
import { ThemeSelector } from '@/components/settings';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { WelcomeToast } from '@/components/ui/welcome-toast';
import { ThemedText } from '@/components/themed-text';
import { useTheme, useAuth } from '@/contexts';
import { todayRoute, MILAN_CENTER } from '@/data/mock-pickups';

export default function HomeScreen() {
  const [activeNav, setActiveNav] = useState('home');
  const [pickups, setPickups] = useState(todayRoute.pickups || []);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPickup, setSelectedPickup] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { user, logout, justLoggedIn, clearJustLoggedIn } = useAuth();

  const courierName = user?.name || 'Corriere';

  const navItems = [
    {
      id: 'home',
      label: 'Ritiri',
      icon: 'cube',
      onPress: () => setActiveNav('home'),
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
      onPress: () => setActiveNav('profile'),
    },
  ];

  // Gestione azioni
  const handleComplete = (pickupId) => {
    setPickups((prev) =>
      prev.map((p) => (p.id === pickupId ? { ...p, status: 'completed' } : p))
    );
  };

  const handleFailed = (pickupId) => {
    setPickups((prev) =>
      prev.map((p) => (p.id === pickupId ? { ...p, status: 'failed' } : p))
    );
  };

  // Filtra ritiri attivi (non completati e non falliti)
  const activePickups = pickups.filter(
    (p) => p.status !== 'completed' && p.status !== 'failed'
  );

  // Apri modal dettaglio
  const openPickupDetail = (pickup) => {
    setSelectedPickup(pickup);
    setModalVisible(true);
  };

  const closePickupDetail = () => {
    setModalVisible(false);
  };

  return (
    <GradientBackground style={styles.container}>
      {activeNav === 'home' && (
        <PageContainer scrollable padded={false} useGradient={false}>
          <View style={[styles.listContainer, { paddingTop: insets.top + 100 }]}>
            {activePickups.map((pickup, index) => (
              <Animated.View
                key={pickup.id}
                entering={FadeInUp.delay(index * 50).duration(300)}
              >
                <PickupCard
                  pickup={pickup}
                  onPress={() => openPickupDetail(pickup)}
                  onComplete={handleComplete}
                  onFailed={handleFailed}
                />
              </Animated.View>
            ))}
          </View>
        </PageContainer>
      )}

      {activeNav === 'map' && (
        <View style={[styles.mapWrapper, { paddingTop: insets.top + 8 }]}>
          <PickupsMap
            pickups={todayRoute.pickups}
            initialRegion={MILAN_CENTER}
            onMarkerPress={openPickupDetail}
          />
        </View>
      )}

      {activeNav === 'profile' && (
        <PageContainer scrollable useGradient={false}>
          <View style={[styles.settingsContainer, { paddingTop: insets.top + 16 }]}>
            {/* Info utente */}
            <Animated.View entering={FadeInUp.duration(300)}>
              <View style={[styles.userCard, styles.glassCard]}>
                <View style={[styles.userAvatar, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <IconSymbol name="person.fill" size={32} color="#ffffff" />
                </View>
                <View style={styles.userInfo}>
                  <ThemedText style={[styles.userName, { color: '#fff' }]}>
                    {courierName}
                  </ThemedText>
                  <ThemedText style={[styles.userEmail, { color: 'rgba(255,255,255,0.7)' }]}>
                    {user?.email || 'corriere@mbe.it'}
                  </ThemedText>
                </View>
              </View>
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(50).duration(300)}>
              <ThemeSelector />
            </Animated.View>

            {/* Logout */}
            <Animated.View entering={FadeInUp.delay(100).duration(300)}>
              <Pressable
                style={[styles.logoutButton, { backgroundColor: 'rgba(239, 68, 68, 0.2)' }]}
                onPress={logout}
              >
                <IconSymbol name="rectangle.portrait.and.arrow.right" size={22} color="#EF4444" />
                <ThemedText style={[styles.logoutText, { color: '#EF4444' }]}>
                  Esci dall'account
                </ThemedText>
              </Pressable>
            </Animated.View>
          </View>
        </PageContainer>
      )}

      <FloatingNavbar items={navItems} activeId={activeNav} />

      {/* Floating Search Bar - Glassmorphism (solo in Ritiri) */}
      {activeNav === 'home' && (
        <View style={[styles.floatingSearchContainer, { top: insets.top + 16 }]}>
          <BlurView
            intensity={80}
            tint="dark"
            style={[styles.searchBar, styles.glassCard]}
          >
            <IconSymbol name="magnifyingglass" size={20} color="rgba(255,255,255,0.6)" />
            <TextInput
              style={[styles.searchInput, { color: '#fff' }]}
              placeholder="Cerca ritiro..."
              placeholderTextColor="rgba(255,255,255,0.5)"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </BlurView>
        </View>
      )}

      {/* Welcome Toast */}
      <WelcomeToast
        visible={justLoggedIn}
        userName={courierName}
        onHide={clearJustLoggedIn}
      />

      {/* Pickup Detail Modal */}
      <PickupDetailModal
        visible={modalVisible}
        pickup={selectedPickup}
        onClose={closePickupDetail}
      />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glassCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
  },
  floatingSearchContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 100,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: 32,
    gap: 12,
    overflow: 'hidden',
    shadowColor: '#0037FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    padding: 0,
  },
  listContainer: {
    paddingTop: 16,
    gap: 16,
  },
  mapWrapper: {
    flex: 1,
    padding: 16,
    paddingBottom: 100,
  },
  settingsContainer: {
    gap: 16,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    gap: 16,
  },
  userAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
