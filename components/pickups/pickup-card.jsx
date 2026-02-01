import { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Pressable, Linking, Alert } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  useSharedValue,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Header con step/gradino per il bottone (stile iOS) - con animazione bordi
const HeaderWithStep = ({ color, notchColor, width, height, expandProgress }) => {
  const r = 34; // raggio delle curve interne del notch
  const stepWidth = 76;
  const stepHeight = 76;
  const cardRadius = 32;
  const overlap = 30; // overlap per eliminare artefatti anti-aliasing

  const stepX = width - stepWidth;

  // Animated props per il path dell'header
  const headerAnimatedProps = useAnimatedProps(() => {
    const progress = expandProgress.value;

    // Interpoliamo i raggi: quando espanso (progress=1) i raggi vanno a 0.01 (non 0 per evitare glitch SVG)
    const cornerRadius = interpolate(progress, [0, 1], [cardRadius, 0.01]);

    // Path con stessa struttura ma raggi interpolati
    const path = `
      M 0,${cornerRadius}
      A ${cornerRadius},${cornerRadius} 0 0 1 ${cornerRadius},0
      L ${stepX - r},0
      A ${r},${r} 0 0 1 ${stepX},${r}
      L ${stepX},${stepHeight - r}
      A ${r},${r} 0 0 0 ${stepX + r},${stepHeight}
      L ${width - r},${stepHeight}
      A ${r},${r} 0 0 1 ${width},${stepHeight + r}
      L ${width},${height - cornerRadius}
      A ${cornerRadius},${cornerRadius} 0 0 1 ${width - cornerRadius},${height}
      L ${cornerRadius},${height}
      A ${cornerRadius},${cornerRadius} 0 0 1 0,${height - cornerRadius}
      Z
    `;

    return { d: path };
  });

  // Animated props per il path del notch
  const notchAnimatedProps = useAnimatedProps(() => {
    const progress = expandProgress.value;

    // Interpola la posizione verticale del fondo del notch
    const notchBottomY = interpolate(progress, [0, 1], [height, stepHeight + overlap]);
    const cornerRadius = interpolate(progress, [0, 1], [cardRadius, 0.01]);

    const path = `
      M ${stepX - overlap},0
      L ${width - cardRadius},0
      A ${cardRadius},${cardRadius} 0 0 1 ${width},${cardRadius}
      L ${width},${notchBottomY - cornerRadius}
      A ${cornerRadius},${cornerRadius} 0 0 1 ${width - cornerRadius},${notchBottomY}
      L ${stepX - overlap},${notchBottomY}
      Z
    `;

    return { d: path };
  });

  return (
    <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
      <AnimatedPath animatedProps={notchAnimatedProps} fill={notchColor} />
      <AnimatedPath animatedProps={headerAnimatedProps} fill={color} />
    </Svg>
  );
};

// Calcola distanza in km tra due coordinate (formula Haversine)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Raggio della Terra in km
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

// Calcola bearing (direzione) tra due coordinate in gradi
const calculateBearing = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;

  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);

  let bearing = toDeg(Math.atan2(y, x));
  return (bearing + 360) % 360; // Normalizza a 0-360
};

// Formatta la distanza
const formatDistance = (km) => {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
};

const statusLabels = {
  pending: 'In attesa',
  in_progress: 'In corso',
  completed: 'Completato',
  failed: 'Fallito',
};

export function PickupCard({ pickup, onPress, onComplete, onFailed, onCall }) {
  const scale = useSharedValue(1);
  const expandProgress = useSharedValue(0);
  const compassRotation = useSharedValue(0);
  const [distance, setDistance] = useState(null);
  const [bearing, setBearing] = useState(0);
  const [headerSize, setHeaderSize] = useState({ width: 0, height: 0 });
  const [isExpanded, setIsExpanded] = useState(false);
  const { colors, isDark } = useTheme();
  const subscriptionRef = useRef(null);

  // Codice ordine formattato
  const orderCode = `MBE-${pickup.id.toString().padStart(4, '0')}`;

  // Colori per gli stati
  const statusColors = {
    pending: colors.primary,
    in_progress: colors.primary,
    completed: colors.success,
    failed: colors.error,
  };

  // Colore overlay per badge/pill nell'header (adattivo al tema)
  const headerOverlay = isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.25)';

  // Ottieni posizione e calcola distanza e bearing
  useEffect(() => {
    let isMounted = true;

    const getLocationData = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        if (isMounted && pickup.coordinates) {
          // Calcola distanza
          const dist = calculateDistance(
            location.coords.latitude,
            location.coords.longitude,
            pickup.coordinates.latitude,
            pickup.coordinates.longitude
          );
          setDistance(dist);

          // Calcola bearing (direzione verso il pickup)
          const calculatedBearing = calculateBearing(
            location.coords.latitude,
            location.coords.longitude,
            pickup.coordinates.latitude,
            pickup.coordinates.longitude
          );
          setBearing(calculatedBearing);
        }
      } catch (error) {
        console.log('Errore posizione:', error);
      }
    };

    getLocationData();

    return () => {
      isMounted = false;
    };
  }, [pickup.coordinates]);

  // Bussola calibrata usando Location.watchHeadingAsync
  useEffect(() => {
    let headingSubscription = null;

    const startHeadingWatch = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;

        headingSubscription = await Location.watchHeadingAsync((heading) => {
          // trueHeading è calibrato rispetto al nord geografico
          const deviceHeading = heading.trueHeading >= 0 ? heading.trueHeading : heading.magHeading;

          // Calcola la rotazione: bearing verso il pickup - heading del dispositivo
          const rotation = bearing - deviceHeading;
          compassRotation.value = withTiming(rotation, { duration: 150 });
        });

        subscriptionRef.current = headingSubscription;
      } catch (error) {
        console.log('Errore heading:', error);
      }
    };

    if (bearing !== 0) {
      startHeadingWatch();
    }

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
    };
  }, [bearing]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const expandedContentStyle = useAnimatedStyle(() => ({
    maxHeight: interpolate(expandProgress.value, [0, 1], [0, 600]),
    opacity: expandProgress.value,
  }));

  // Animazione rotazione chevron
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(expandProgress.value, [0, 1], [0, 180])}deg` }],
  }));

  // Animazione bussola (punta verso il pickup usando magnetometro)
  const compassStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${compassRotation.value}deg` }],
  }));

  const handlePressIn = () => {
    scale.value = withTiming(0.98);
  };

  const handlePressOut = () => {
    scale.value = withTiming(1);
  };

  const toggleExpand = () => {
    const newExpanded = !isExpanded;
    setIsExpanded(newExpanded);
    expandProgress.value = withTiming(newExpanded ? 1 : 0, {
      duration: 300,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
  };

  const handleNavigate = () => {
    const address = encodeURIComponent(
      `${pickup.address}, ${pickup.postalCode} ${pickup.city}`
    );
    Linking.openURL(`maps://?daddr=${address}`);
  };

  const handleCall = () => {
    Linking.openURL(`tel:${pickup.phone}`);
    onCall?.();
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
      onComplete?.(pickup.id, result.assets[0].uri);
    }
  };

  const isCompleted = pickup.status === 'completed';
  const isFailed = pickup.status === 'failed';
  const isActive = !isCompleted && !isFailed;
  const headerColor = statusColors[pickup.status];

  return (
    <Animated.View
      style={[styles.card, styles.glassCard, animatedStyle]}
    >
      {/* Header colorato con step - tappabile per espandere */}
      <Pressable
        style={styles.headerWrapper}
        onLayout={(e) => setHeaderSize({
          width: e.nativeEvent.layout.width,
          height: e.nativeEvent.layout.height,
        })}
        onPress={toggleExpand}
      >
        {headerSize.width > 0 && (
          <HeaderWithStep
            color={headerColor}
            notchColor="transparent"
            width={headerSize.width}
            height={headerSize.height}
            expandProgress={expandProgress}
          />
        )}
        <View style={styles.header}>
          {/* Bottone espandi/collassa - sempre visibile nello step */}
          <View style={[styles.cornerButton, { backgroundColor: headerColor }]}>
            <Animated.View style={chevronStyle}>
              <IconSymbol
                name="chevron.down"
                size={20}
                color={colors.textOnPrimary}
              />
            </Animated.View>
          </View>

          {/* Prima riga: Codice ordine + Status + Colli */}
          <View style={styles.headerTop}>
            <View style={[styles.orderCodeBadge, { backgroundColor: headerOverlay }]}>
              <ThemedText style={[styles.orderCodeText, { color: colors.textOnPrimary }]}>
                {orderCode}
              </ThemedText>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: headerOverlay }]}>
              <ThemedText style={[styles.statusText, { color: colors.textOnPrimary }]}>
                {statusLabels[pickup.status]}
              </ThemedText>
            </View>

            <View style={[styles.packagesBadge, { backgroundColor: headerOverlay }]}>
              <IconSymbol name="cube" size={14} color={colors.textOnPrimary} />
              <ThemedText style={[styles.packagesText, { color: colors.textOnPrimary }]}>
                {pickup.packages}
              </ThemedText>
            </View>
          </View>

          {/* Seconda riga: Orario + Distanza + Chevron (quando collassato) */}
          <View style={styles.headerBottom}>
            <View style={[styles.pill, { backgroundColor: headerOverlay }]}>
              <IconSymbol name="clock" size={15} color={colors.textOnPrimary} />
              <ThemedText style={[styles.pillText, { color: colors.textOnPrimary }]}>
                {pickup.timeSlot}
              </ThemedText>
            </View>
            {distance !== null && (
              <View style={[styles.distancePill, { backgroundColor: headerOverlay }]}>
                <Animated.View style={compassStyle}>
                  <IconSymbol name="location.north.fill" size={14} color={colors.textOnPrimary} />
                </Animated.View>
                <ThemedText style={[styles.distanceText, { color: colors.textOnPrimary }]}>
                  {formatDistance(distance)}
                </ThemedText>
              </View>
            )}
          </View>
        </View>

      </Pressable>

      {/* Contenuto espandibile */}
      <Animated.View style={[styles.expandableContent, expandedContentStyle]}>
        <Pressable
          style={styles.content}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
        {/* Indirizzo */}
        <View style={styles.addressRow}>
          <View style={[styles.addressIcon, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
            <IconSymbol name="location.fill" size={20} color={colors.accent} />
          </View>
          <View style={styles.addressContent}>
            <ThemedText
              style={[styles.addressText, { color: '#fff' }]}
              numberOfLines={1}
            >
              {pickup.address}
            </ThemedText>
            <ThemedText style={[styles.addressCity, { color: 'rgba(255,255,255,0.6)' }]}>
              {pickup.postalCode} {pickup.city}
            </ThemedText>
          </View>
        </View>

        {/* Cliente */}
        <View style={styles.addressRow}>
          <View style={[styles.addressIcon, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
            <IconSymbol name="person.fill" size={20} color="#fff" />
          </View>
          <View style={styles.addressContent}>
            <ThemedText
              style={[styles.addressText, { color: '#fff' }]}
              numberOfLines={1}
            >
              {pickup.customerName}
            </ThemedText>
            {pickup.companyName && (
              <ThemedText style={[styles.addressCity, { color: 'rgba(255,255,255,0.6)' }]}>
                {pickup.companyName}
              </ThemedText>
            )}
          </View>
        </View>

        {/* Note se presenti */}
        {pickup.notes && (
          <View style={[styles.notesRow, { backgroundColor: 'rgba(255, 193, 7, 0.15)' }]}>
            <IconSymbol
              name="exclamationmark.circle"
              size={16}
              color={colors.warning}
            />
            <ThemedText
              style={[styles.notesText, { color: colors.warning }]}
              numberOfLines={2}
            >
              {pickup.notes}
            </ThemedText>
          </View>
        )}
      </Pressable>

      {/* Azioni - solo se attivo */}
      {isActive && (
        <View style={styles.actions}>
          <Pressable style={styles.navigateButton} onPress={handleNavigate}>
            <BlurView
              intensity={80}
              tint={isDark ? 'dark' : 'light'}
              style={[
                styles.blurButton,
                {
                  backgroundColor: isDark ? 'rgba(212, 130, 10, 0.25)' : 'rgba(254, 152, 32, 0.2)',
                  borderColor: isDark ? 'rgba(212, 130, 10, 0.3)' : 'rgba(254, 152, 32, 0.3)',
                },
              ]}
            >
              <IconSymbol name="location.fill" size={20} color={colors.accent} />
              <ThemedText style={[styles.navigateText, { color: colors.accent }]}>
                NAVIGA
              </ThemedText>
            </BlurView>
          </Pressable>

          <Pressable style={styles.callButton} onPress={handleCall}>
            <BlurView
              intensity={80}
              tint={isDark ? 'dark' : 'light'}
              style={[
                styles.blurButtonSquare,
                {
                  backgroundColor: isDark ? 'rgba(61, 80, 200, 0.25)' : 'rgba(74, 92, 216, 0.15)',
                  borderColor: isDark ? 'rgba(61, 80, 200, 0.3)' : 'rgba(74, 92, 216, 0.25)',
                },
              ]}
            >
              <IconSymbol name="phone.fill" size={20} color={colors.primary} />
            </BlurView>
          </Pressable>
        </View>
      )}

      {/* Azioni rapide - solo se attivo */}
      {isActive && (
        <View style={styles.quickActions}>
          <Pressable style={styles.actionButton} onPress={handlePickupComplete}>
            <BlurView
              intensity={80}
              tint={isDark ? 'dark' : 'light'}
              style={[
                styles.blurButton,
                {
                  backgroundColor: isDark ? 'rgba(42, 170, 122, 0.25)' : 'rgba(42, 170, 122, 0.15)',
                  borderColor: isDark ? 'rgba(42, 170, 122, 0.3)' : 'rgba(42, 170, 122, 0.25)',
                },
              ]}
            >
              <IconSymbol name="camera.fill" size={18} color={colors.success} />
              <ThemedText style={[styles.actionText, { color: colors.success }]}>
                Ritira
              </ThemedText>
            </BlurView>
          </Pressable>

          <Pressable style={styles.actionButton} onPress={() => onFailed?.(pickup.id)}>
            <BlurView
              intensity={80}
              tint={isDark ? 'dark' : 'light'}
              style={[
                styles.blurButton,
                {
                  backgroundColor: isDark ? 'rgba(201, 58, 58, 0.25)' : 'rgba(201, 58, 58, 0.15)',
                  borderColor: isDark ? 'rgba(201, 58, 58, 0.3)' : 'rgba(201, 58, 58, 0.25)',
                },
              ]}
            >
              <IconSymbol name="xmark.circle.fill" size={18} color={colors.error} />
              <ThemedText style={[styles.actionText, { color: colors.error }]}>
                Non riuscito
              </ThemedText>
            </BlurView>
          </Pressable>
        </View>
      )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 32,
    borderCurve: 'continuous',
    overflow: 'hidden',
    shadowColor: '#0037FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 8,
  },
  glassCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
  },

  cornerButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },

  headerWrapper: {
    position: 'relative',
  },
  expandableContent: {
    overflow: 'hidden',
  },
  header: {
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 28,
    position: 'relative',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 8,
  },
  orderCodeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  orderCodeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  packagesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  packagesText: {
    fontSize: 13,
    fontWeight: '600',
  },
  headerBottom: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  pillText: {
    fontSize: 14,
    fontWeight: '500',
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  distanceText: {
    fontSize: 13,
    fontWeight: '600',
  },

  content: {
    padding: 16,
    gap: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  addressIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressContent: {
    flex: 1,
  },
  addressText: {
    fontSize: 17,
    fontWeight: '600',
  },
  addressCity: {
    fontSize: 14,
    marginTop: 2,
  },
  notesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 9999,
  },
  notesText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },

  actions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  navigateButton: {
    flex: 1,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  blurButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  blurButtonSquare: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  navigateText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  callButton: {
    borderRadius: 9999,
    overflow: 'hidden',
  },

  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  actionButton: {
    flex: 1,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
