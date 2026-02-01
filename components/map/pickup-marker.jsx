import { StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { ThemedText } from '@/components/themed-text';
import { Brand } from '@/constants/brand';

const statusColors = {
  pending: Brand.colors.primary,
  in_progress: Brand.colors.info,
  completed: Brand.colors.success,
  failed: Brand.colors.error,
};

export function PickupMarker({ pickup, onPress }) {
  const color = statusColors[pickup.status];
  const isUrgent = pickup.priority === 'urgent';

  return (
    <Marker
      coordinate={pickup.coordinates}
      onPress={onPress}
      tracksViewChanges={false}
    >
      <View style={styles.container}>
        {/* Pin principale */}
        <View style={[styles.pin, { backgroundColor: color }]}>
          <ThemedText style={styles.pinText}>{pickup.packages}</ThemedText>
        </View>
        {/* Triangolo sotto */}
        <View style={[styles.triangle, { borderTopColor: color }]} />
        {/* Badge urgente */}
        {isUrgent && (
          <View style={styles.urgentBadge}>
            <ThemedText style={styles.urgentText}>!</ThemedText>
          </View>
        )}
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  pin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Brand.colors.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  pinText: {
    color: Brand.colors.textOnPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  triangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -2,
  },
  urgentBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Brand.colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Brand.colors.background,
  },
  urgentText: {
    color: Brand.colors.textOnPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
});
