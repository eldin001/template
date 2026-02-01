import { useEffect } from 'react';
import { StyleSheet, View, Pressable, Dimensions, Linking, ScrollView } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export function PickupDetailModal({ visible, pickup, onClose, onNavigate, onCall }) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 350, easing: Easing.out(Easing.cubic) });
      backdropOpacity.value = withTiming(1, { duration: 300 });
    } else {
      translateY.value = withTiming(SCREEN_HEIGHT, { duration: 350, easing: Easing.in(Easing.cubic) });
      backdropOpacity.value = withTiming(0, { duration: 300 });
    }
  }, [visible]);

  const modalStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const handleNavigate = () => {
    if (!pickup) return;
    const address = encodeURIComponent(
      `${pickup.address}, ${pickup.postalCode} ${pickup.city}`
    );
    Linking.openURL(`maps://?daddr=${address}`);
    onNavigate?.();
  };

  const handleCall = () => {
    if (!pickup) return;
    Linking.openURL(`tel:${pickup.phone}`);
    onCall?.();
  };

  if (!pickup) return null;

  const orderCode = `MBE-${pickup.id.toString().padStart(4, '0')}`;

  const statusLabels = {
    pending: 'In attesa',
    in_progress: 'In corso',
    completed: 'Completato',
    failed: 'Fallito',
  };

  const statusColors = {
    pending: colors.primary,
    in_progress: colors.primary,
    completed: colors.success,
    failed: colors.error,
  };

  return (
    <View style={styles.container} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable style={styles.backdropPressable} onPress={onClose}>
          <BlurView
            intensity={40}
            tint={isDark ? 'dark' : 'light'}
            style={styles.backdropBlur}
          />
        </Pressable>
      </Animated.View>

      {/* Modal */}
      <Animated.View style={[styles.modal, modalStyle]}>
        <LinearGradient
          colors={['#0037FF', '#000000']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientBackground}
        >
          {/* Header con close button */}
          <View style={[styles.headerTop, { paddingTop: insets.top + 12 }]}>
            <Pressable
              style={styles.closeButton}
              onPress={onClose}
              hitSlop={12}
            >
              <IconSymbol name="xmark" size={20} color="#fff" />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
          {/* Hero Section - Order Code & Status */}
          <View style={styles.heroSection}>
            <View style={[styles.orderCodeContainer, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
              <IconSymbol name="shippingbox.fill" size={18} color="#fff" />
              <ThemedText style={[styles.orderCode, { color: '#fff' }]}>
                {orderCode}
              </ThemedText>
            </View>
            <View style={[styles.statusPill, { backgroundColor: statusColors[pickup.status] + '30' }]}>
              <View style={[styles.statusDot, { backgroundColor: statusColors[pickup.status] }]} />
              <ThemedText style={[styles.statusText, { color: statusColors[pickup.status] }]}>
                {statusLabels[pickup.status]}
              </ThemedText>
            </View>
          </View>

          {/* Time Card */}
          <View style={[styles.timeCard, styles.glassCard]}>
            <View style={[styles.timeIconContainer, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
              <IconSymbol name="clock.fill" size={22} color="#fff" />
            </View>
            <View style={styles.timeContent}>
              <ThemedText style={[styles.timeLabel, { color: 'rgba(255,255,255,0.6)' }]}>
                Fascia oraria
              </ThemedText>
              <ThemedText style={[styles.timeValue, { color: '#fff' }]}>
                {pickup.timeSlot}
              </ThemedText>
            </View>
            {pickup.priority === 'urgent' && (
              <View style={[styles.urgentBadge, { backgroundColor: colors.error }]}>
                <IconSymbol name="exclamationmark.triangle.fill" size={12} color="#fff" />
                <ThemedText style={styles.urgentText}>URGENTE</ThemedText>
              </View>
            )}
          </View>

          {/* Info Cards Grid */}
          <View style={styles.infoGrid}>
            {/* Customer Card */}
            <View style={[styles.infoCard, styles.glassCard]}>
              <View style={[styles.infoCardIcon, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
                <IconSymbol name="person.fill" size={20} color="#fff" />
              </View>
              <ThemedText style={[styles.infoCardLabel, { color: 'rgba(255,255,255,0.6)' }]}>
                Cliente
              </ThemedText>
              <ThemedText style={[styles.infoCardValue, { color: '#fff' }]} numberOfLines={2}>
                {pickup.customerName}
              </ThemedText>
              {pickup.companyName && (
                <ThemedText style={[styles.infoCardSub, { color: 'rgba(255,255,255,0.5)' }]} numberOfLines={1}>
                  {pickup.companyName}
                </ThemedText>
              )}
            </View>

            {/* Phone Card */}
            <Pressable
              style={[styles.infoCard, styles.glassCard]}
              onPress={handleCall}
            >
              <View style={[styles.infoCardIcon, { backgroundColor: 'rgba(42, 170, 122, 0.25)' }]}>
                <IconSymbol name="phone.fill" size={20} color={colors.success} />
              </View>
              <ThemedText style={[styles.infoCardLabel, { color: 'rgba(255,255,255,0.6)' }]}>
                Telefono
              </ThemedText>
              <ThemedText style={[styles.infoCardValue, { color: colors.success }]}>
                {pickup.phone}
              </ThemedText>
              <ThemedText style={[styles.infoCardSub, { color: 'rgba(255,255,255,0.5)' }]}>
                Tocca per chiamare
              </ThemedText>
            </Pressable>
          </View>

          {/* Address Card - Full Width */}
          <Pressable
            style={[styles.addressCard, styles.glassCard]}
            onPress={handleNavigate}
          >
            <View style={[styles.addressIconContainer, { backgroundColor: 'rgba(254, 152, 32, 0.25)' }]}>
              <IconSymbol name="location.fill" size={24} color={colors.accent} />
            </View>
            <View style={styles.addressContent}>
              <ThemedText style={[styles.addressLabel, { color: 'rgba(255,255,255,0.6)' }]}>
                Indirizzo di ritiro
              </ThemedText>
              <ThemedText style={[styles.addressValue, { color: '#fff' }]}>
                {pickup.address}
              </ThemedText>
              <ThemedText style={[styles.addressSub, { color: 'rgba(255,255,255,0.7)' }]}>
                {pickup.postalCode} {pickup.city}
              </ThemedText>
            </View>
            <View style={[styles.navigateChevron, { backgroundColor: 'rgba(254, 152, 32, 0.25)' }]}>
              <IconSymbol name="arrow.right" size={16} color={colors.accent} />
            </View>
          </Pressable>

          {/* Stats Row */}
          <View style={styles.statsContainer}>
            <View style={[styles.statItem, styles.glassCard]}>
              <IconSymbol name="cube.fill" size={22} color="#fff" />
              <ThemedText style={[styles.statNumber, { color: '#fff' }]}>
                {pickup.packages}
              </ThemedText>
              <ThemedText style={[styles.statLabel, { color: 'rgba(255,255,255,0.6)' }]}>
                Colli
              </ThemedText>
            </View>
            {pickup.estimatedWeight && (
              <View style={[styles.statItem, styles.glassCard]}>
                <IconSymbol name="scalemass.fill" size={22} color={colors.accent} />
                <ThemedText style={[styles.statNumber, { color: colors.accent }]}>
                  {pickup.estimatedWeight}
                </ThemedText>
                <ThemedText style={[styles.statLabel, { color: 'rgba(255,255,255,0.6)' }]}>
                  Peso
                </ThemedText>
              </View>
            )}
          </View>

          {/* Notes */}
          {pickup.notes && (
            <View style={[styles.notesCard, {
              backgroundColor: 'rgba(255, 193, 7, 0.15)',
              borderColor: 'rgba(255, 193, 7, 0.3)',
            }]}>
              <View style={styles.notesHeader}>
                <IconSymbol name="exclamationmark.circle.fill" size={18} color={colors.warning} />
                <ThemedText style={[styles.notesTitle, { color: colors.warning }]}>
                  Note importanti
                </ThemedText>
              </View>
              <ThemedText style={[styles.notesText, { color: '#fff' }]}>
                {pickup.notes}
              </ThemedText>
            </View>
          )}
          </ScrollView>

          {/* Action Buttons */}
          <View style={[styles.actionsContainer, { paddingBottom: insets.bottom + 20 }]}>
            <Pressable
              style={[styles.actionBtn, styles.actionBtnSecondary]}
              onPress={handleNavigate}
            >
              <IconSymbol name="location.fill" size={20} color="#fff" />
              <ThemedText style={[styles.actionBtnText, { color: '#fff' }]}>
                Naviga
              </ThemedText>
            </Pressable>

            <Pressable
              style={[styles.actionBtn, styles.actionBtnPrimary]}
              onPress={handleCall}
            >
              <IconSymbol name="phone.fill" size={20} color="#fff" />
              <ThemedText style={[styles.actionBtnText, { color: '#fff' }]}>
                Chiama
              </ThemedText>
            </Pressable>
          </View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  backdropPressable: {
    flex: 1,
  },
  backdropBlur: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  modal: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    shadowColor: '#0037FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 16,
  },
  gradientBackground: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  glassCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingBottom: 8,
    paddingHorizontal: 16,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  orderCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  orderCode: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  timeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 16,
    gap: 14,
  },
  timeIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeContent: {
    flex: 1,
  },
  timeLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
  },
  timeValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  urgentText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  infoCard: {
    flex: 1,
    padding: 16,
    gap: 4,
  },
  infoCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  infoCardLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoCardValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  infoCardSub: {
    fontSize: 12,
    marginTop: 2,
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 16,
    gap: 14,
  },
  addressIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressContent: {
    flex: 1,
  },
  addressLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  addressValue: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  addressSub: {
    fontSize: 14,
  },
  navigateChevron: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  notesCard: {
    padding: 16,
    borderRadius: 32,
    gap: 10,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notesTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  notesText: {
    fontSize: 14,
    lineHeight: 22,
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 32,
  },
  actionBtnSecondary: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  actionBtnPrimary: {
    backgroundColor: '#0037FF',
    shadowColor: '#0037FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  actionBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
