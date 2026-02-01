import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts';
import { todayRoute } from '@/data/mock-pickups';

// Calcola distanza
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const formatDistance = (km) => {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
};

// Componente barra di progresso
const ProgressBar = ({ progress, distance, colors }) => {
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withDelay(
      300,
      withTiming(progress, {
        duration: 1000,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [progress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.value}%`,
  }));

  const indicatorStyle = useAnimatedStyle(() => ({
    left: `${animatedProgress.value}%`,
    transform: [{ translateX: -20 }],
  }));

  const getProgressColor = () => {
    if (progress >= 80) return colors.success;
    if (progress >= 50) return colors.warning;
    return colors.primary;
  };

  const getProgressLabel = () => {
    if (progress >= 90) return 'Quasi arrivato!';
    if (progress >= 70) return 'Molto vicino';
    if (progress >= 50) return 'In avvicinamento';
    if (progress >= 25) return 'In viaggio';
    return 'In transito';
  };

  return (
    <View style={progressStyles.container}>
      <View style={progressStyles.labelRow}>
        <ThemedText style={[progressStyles.label, { color: colors.textOnPrimary }]}>
          {getProgressLabel()}
        </ThemedText>
        {distance !== null && (
          <View style={[progressStyles.distanceBadge, { backgroundColor: 'rgba(0, 0, 0, 0.2)' }]}>
            <IconSymbol name="location.fill" size={14} color={colors.textOnPrimary} />
            <ThemedText style={[progressStyles.distanceText, { color: colors.textOnPrimary }]}>
              {formatDistance(distance)}
            </ThemedText>
          </View>
        )}
      </View>
      <View style={progressStyles.trackContainer}>
        <View style={progressStyles.track}>
          <Animated.View
            style={[
              progressStyles.fill,
              { backgroundColor: getProgressColor() },
              fillStyle,
            ]}
          />
        </View>
        <Animated.View style={[progressStyles.indicator, indicatorStyle]}>
          <View
            style={[
              progressStyles.indicatorInner,
              { backgroundColor: getProgressColor() },
            ]}
          >
            <View style={{ transform: [{ rotate: '40deg' }] }}>
              <IconSymbol name="location.fill" size={18} color="#ffffff" />
            </View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
};

const progressStyles = StyleSheet.create({
  container: {
    marginTop: 20,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  distanceText: {
    fontSize: 14,
    fontWeight: '600',
  },
  trackContainer: {
    height: 40,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 6,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 6,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicatorInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
});

const statusLabels = {
  pending: 'In attesa',
  in_progress: 'In corso',
  completed: 'Completato',
  failed: 'Fallito',
};

// Calcola progresso basato sulla distanza (5km = 0%, 0m = 100%)
const calculateProgress = (distanceKm) => {
  const maxDistance = 5; // km - distanza massima per 0%
  const minDistance = 0.05; // km (50m) - distanza minima per 100%

  if (distanceKm <= minDistance) return 100;
  if (distanceKm >= maxDistance) return 0;

  // Interpolazione lineare inversa
  const progress = ((maxDistance - distanceKm) / (maxDistance - minDistance)) * 100;
  return Math.round(progress);
};

export default function PickupDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [distance, setDistance] = useState(null);
  const [progress, setProgress] = useState(0);
  const [locationError, setLocationError] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const { colors, isDark } = useTheme();

  // Colori per gli stati
  const statusColors = {
    pending: colors.primary,
    in_progress: colors.primary,
    completed: colors.success,
    failed: colors.error,
  };

  // Colore overlay per badge nell'header
  const headerOverlay = isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(255, 255, 255, 0.25)';

  const pickup = todayRoute.pickups?.find((p) => p.id === id);

  // Tracciamento posizione in tempo reale
  useEffect(() => {
    if (!pickup?.coordinates) return;

    let locationSubscription = null;

    const startWatching = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocationError('Permesso posizione non concesso');
          return;
        }

        // Ottieni posizione iniziale
        const initialLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        const initialDist = calculateDistance(
          initialLocation.coords.latitude,
          initialLocation.coords.longitude,
          pickup.coordinates.latitude,
          pickup.coordinates.longitude
        );
        setDistance(initialDist);
        setProgress(calculateProgress(initialDist));

        // Inizia il tracciamento continuo
        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 5000, // Aggiorna ogni 5 secondi
            distanceInterval: 10, // O quando si muove di 10 metri
          },
          (location) => {
            const dist = calculateDistance(
              location.coords.latitude,
              location.coords.longitude,
              pickup.coordinates.latitude,
              pickup.coordinates.longitude
            );
            setDistance(dist);
            setProgress(calculateProgress(dist));
          }
        );
      } catch (error) {
        console.log('Errore posizione:', error);
        setLocationError('Errore nel tracciamento della posizione');
      }
    };

    startWatching();

    // Cleanup: rimuovi il watcher quando il componente viene smontato
    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, [pickup?.coordinates]);

  // Simulazione avvicinamento
  useEffect(() => {
    if (!isSimulating) return;

    let simulatedDistance = 5; // Inizia da 5km
    setDistance(simulatedDistance);
    setProgress(calculateProgress(simulatedDistance));

    const interval = setInterval(() => {
      // Diminuisci la distanza progressivamente
      if (simulatedDistance > 0.5) {
        simulatedDistance -= 0.3; // -300m ogni step
      } else if (simulatedDistance > 0.1) {
        simulatedDistance -= 0.05; // -50m quando vicino
      } else if (simulatedDistance > 0.02) {
        simulatedDistance -= 0.02; // -20m quando molto vicino
      } else {
        simulatedDistance = 0.02; // Arrivato (20m)
        clearInterval(interval);
        setIsSimulating(false);
      }

      setDistance(Math.max(simulatedDistance, 0.02));
      setProgress(calculateProgress(simulatedDistance));
    }, 800); // Aggiorna ogni 800ms

    return () => clearInterval(interval);
  }, [isSimulating]);

  // Funzione per avviare simulazione
  const startSimulation = () => {
    setIsSimulating(true);
  };

  if (!pickup) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <ThemedText>Ritiro non trovato</ThemedText>
      </View>
    );
  }

  const handleNavigate = () => {
    const address = encodeURIComponent(
      `${pickup.address}, ${pickup.postalCode} ${pickup.city}`
    );
    Linking.openURL(`maps://?daddr=${address}`);
  };

  const handleCall = () => {
    Linking.openURL(`tel:${pickup.phone}`);
  };

  const handlePickupComplete = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Permesso negato',
        'È necessario il permesso della fotocamera per confermare il ritiro.',
        [{ text: 'OK' }]
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets?.[0]) {
      Alert.alert('Ritiro completato', 'La foto è stata salvata.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    }
  };

  const handleFailed = () => {
    Alert.alert(
      'Ritiro non riuscito',
      'Vuoi segnalare questo ritiro come non riuscito?',
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Conferma',
          style: 'destructive',
          onPress: () => router.back(),
        },
      ]
    );
  };

  const headerColor = statusColors[pickup.status];
  const isActive = pickup.status !== 'completed' && pickup.status !== 'failed';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header con sfondo colorato */}
      <Animated.View
        entering={FadeInUp.duration(400)}
        style={[
          styles.header,
          { backgroundColor: headerColor, paddingTop: insets.top + 8 },
        ]}
      >
        <View style={styles.headerTopRow}>
          <Pressable
            style={[styles.backButton, { backgroundColor: headerOverlay }]}
            onPress={() => router.back()}
          >
            <IconSymbol name="chevron.left" size={24} color={colors.textOnPrimary} />
          </Pressable>

          <View style={[styles.statusBadge, { backgroundColor: headerOverlay }]}>
            <ThemedText style={[styles.statusText, { color: colors.textOnPrimary }]}>
              {statusLabels[pickup.status]}
            </ThemedText>
          </View>
        </View>

        <View style={styles.headerInfoRow}>
          <View style={styles.headerInfo}>
            <View style={styles.headerRow}>
              <IconSymbol name="clock" size={18} color={colors.textOnPrimary} />
              <ThemedText
                style={[styles.headerInfoText, { color: colors.textOnPrimary }]}
              >
                {pickup.timeSlot}
              </ThemedText>
            </View>
            <View style={styles.headerRow}>
              <IconSymbol name="cube" size={18} color={colors.textOnPrimary} />
              <ThemedText
                style={[styles.headerInfoText, { color: colors.textOnPrimary }]}
              >
                {pickup.packages} {pickup.packages === 1 ? 'collo' : 'colli'}
              </ThemedText>
            </View>
          </View>

          <Pressable
            style={[styles.simButton, { backgroundColor: headerOverlay }]}
            onPress={startSimulation}
            disabled={isSimulating}
          >
            <IconSymbol
              name={isSimulating ? "ellipsis" : "play.fill"}
              size={16}
              color={colors.textOnPrimary}
            />
            <ThemedText style={[styles.simButtonText, { color: colors.textOnPrimary }]}>
              {isSimulating ? 'Simulando...' : 'Simula'}
            </ThemedText>
          </Pressable>
        </View>

        <ProgressBar progress={progress} distance={distance} colors={colors} />

        <View
          style={[styles.headerCurve, { backgroundColor: colors.background }]}
        >
          <View style={[styles.curveOverlay, { backgroundColor: headerColor }]} />
        </View>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Sezione Indirizzo */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(400)}
          style={[styles.section, { backgroundColor: colors.surface }]}
        >
          <View style={styles.sectionHeader}>
            <View
              style={[
                styles.sectionIcon,
                { backgroundColor: colors.primary + '10' },
              ]}
            >
              <IconSymbol name="location.fill" size={22} color={colors.primary} />
            </View>
            <ThemedText
              style={[styles.sectionTitle, { color: colors.textSecondary }]}
            >
              Indirizzo
            </ThemedText>
          </View>
          <View style={styles.sectionContent}>
            <ThemedText
              style={[styles.addressMain, { color: colors.textPrimary }]}
            >
              {pickup.address}
            </ThemedText>
            <ThemedText
              style={[styles.addressSecondary, { color: colors.textSecondary }]}
            >
              {pickup.postalCode} {pickup.city}
            </ThemedText>
          </View>
          <Pressable
            style={[styles.mapButton, { backgroundColor: colors.info + '10' }]}
            onPress={handleNavigate}
          >
            <IconSymbol name="map.fill" size={18} color={colors.info} />
            <ThemedText style={[styles.mapButtonText, { color: colors.info }]}>
              Apri in Mappe
            </ThemedText>
          </Pressable>
        </Animated.View>

        {/* Sezione Cliente */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(400)}
          style={[styles.section, { backgroundColor: colors.surface }]}
        >
          <View style={styles.sectionHeader}>
            <View
              style={[
                styles.sectionIcon,
                { backgroundColor: colors.textSecondary + '10' },
              ]}
            >
              <IconSymbol
                name="person.fill"
                size={22}
                color={colors.textSecondary}
              />
            </View>
            <ThemedText
              style={[styles.sectionTitle, { color: colors.textSecondary }]}
            >
              Cliente
            </ThemedText>
          </View>
          <View style={styles.sectionContent}>
            <ThemedText
              style={[styles.customerName, { color: colors.textPrimary }]}
            >
              {pickup.customerName}
            </ThemedText>
            {pickup.companyName && (
              <ThemedText
                style={[styles.companyName, { color: colors.textSecondary }]}
              >
                {pickup.companyName}
              </ThemedText>
            )}
          </View>
          <Pressable
            style={[styles.callButton, { backgroundColor: colors.success + '10' }]}
            onPress={handleCall}
          >
            <IconSymbol name="phone.fill" size={18} color={colors.success} />
            <ThemedText style={[styles.callButtonText, { color: colors.success }]}>
              {pickup.phone}
            </ThemedText>
          </Pressable>
        </Animated.View>

        {/* Sezione Note */}
        {pickup.notes && (
          <Animated.View
            entering={FadeInDown.delay(300).duration(400)}
            style={[styles.section, { backgroundColor: colors.surface }]}
          >
            <View style={styles.sectionHeader}>
              <View
                style={[
                  styles.sectionIcon,
                  { backgroundColor: colors.warning + '15' },
                ]}
              >
                <IconSymbol
                  name="exclamationmark.circle"
                  size={22}
                  color={colors.warning}
                />
              </View>
              <ThemedText
                style={[styles.sectionTitle, { color: colors.textSecondary }]}
              >
                Note
              </ThemedText>
            </View>
            <View
              style={[
                styles.notesContent,
                { backgroundColor: colors.warning + '10' },
              ]}
            >
              <ThemedText style={[styles.notesText, { color: colors.warning }]}>
                {pickup.notes}
              </ThemedText>
            </View>
          </Animated.View>
        )}

        {/* Sezione Mappa */}
        {pickup.coordinates && (
          <Animated.View
            entering={FadeInDown.delay(400).duration(400)}
            style={[styles.section, { backgroundColor: colors.surface }]}
          >
            <View style={styles.sectionHeader}>
              <View
                style={[
                  styles.sectionIcon,
                  { backgroundColor: colors.info + '15' },
                ]}
              >
                <IconSymbol name="map.fill" size={22} color={colors.info} />
              </View>
              <ThemedText
                style={[styles.sectionTitle, { color: colors.textSecondary }]}
              >
                Percorso
              </ThemedText>
            </View>
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: pickup.coordinates.latitude,
                  longitude: pickup.coordinates.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                scrollEnabled={false}
                zoomEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
              >
                <Marker
                  coordinate={{
                    latitude: pickup.coordinates.latitude,
                    longitude: pickup.coordinates.longitude,
                  }}
                  title={pickup.customerName}
                  description={pickup.address}
                />
              </MapView>
              <Pressable
                style={[
                  styles.mapOverlay,
                  {
                    backgroundColor: isDark
                      ? 'rgba(26, 26, 26, 0.95)'
                      : 'rgba(255, 255, 255, 0.95)',
                  },
                ]}
                onPress={handleNavigate}
              >
                <View style={styles.mapOverlayContent}>
                  <IconSymbol
                    name="arrow.triangle.turn.up.right.diamond.fill"
                    size={20}
                    color={colors.info}
                  />
                  <ThemedText
                    style={[styles.mapOverlayText, { color: colors.info }]}
                  >
                    Tocca per navigare
                  </ThemedText>
                </View>
              </Pressable>
            </View>
          </Animated.View>
        )}

        <View style={{ height: 200 }} />
      </ScrollView>

      {/* Azioni fisse in basso */}
      {isActive && (
        <Animated.View
          entering={FadeInUp.delay(400).duration(400)}
          style={[
            styles.actionsContainer,
            {
              paddingBottom: insets.bottom + 16,
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          <View style={styles.actionsRow}>
            <Pressable
              style={[styles.navigateButton, { backgroundColor: colors.info }]}
              onPress={handleNavigate}
            >
              <IconSymbol name="location.fill" size={24} color="#ffffff" />
              <ThemedText style={styles.navigateText}>NAVIGA</ThemedText>
            </Pressable>
            <Pressable
              style={[
                styles.phoneButton,
                { backgroundColor: colors.primary + '15' },
              ]}
              onPress={handleCall}
            >
              <IconSymbol name="phone.fill" size={24} color={colors.primary} />
            </Pressable>
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              style={[styles.completeButton, { backgroundColor: colors.success }]}
              onPress={handlePickupComplete}
            >
              <IconSymbol name="camera.fill" size={20} color="#ffffff" />
              <ThemedText style={styles.completeText}>Ritira</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.failedButton, { backgroundColor: colors.error }]}
              onPress={handleFailed}
            >
              <IconSymbol name="xmark.circle.fill" size={20} color="#ffffff" />
              <ThemedText style={styles.failedText}>Non riuscito</ThemedText>
            </Pressable>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    paddingHorizontal: 16,
    paddingBottom: 56,
    position: 'relative',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 15,
    fontWeight: '600',
  },
  headerInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerInfo: {
    flexDirection: 'row',
    gap: 24,
  },
  simButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  simButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerInfoText: {
    fontSize: 16,
    fontWeight: '500',
  },
  headerCurve: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 28,
  },
  curveOverlay: {
    flex: 1,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },

  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },

  section: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  sectionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionContent: {
    marginBottom: 12,
  },

  addressMain: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  addressSecondary: {
    fontSize: 16,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  mapButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },

  customerName: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  companyName: {
    fontSize: 16,
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  callButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },

  notesContent: {
    padding: 14,
    borderRadius: 12,
  },
  notesText: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
  },

  mapContainer: {
    height: 160,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  mapOverlayContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mapOverlayText: {
    fontSize: 14,
    fontWeight: '600',
  },

  actionsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 10,
    borderTopWidth: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  navigateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: 9999,
  },
  navigateText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  phoneButton: {
    width: 60,
    height: 60,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 9999,
  },
  completeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  failedButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 9999,
  },
  failedText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});
