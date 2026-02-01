import { StyleSheet, View } from 'react-native';
import { PROVIDER_DEFAULT } from 'react-native-maps';
import ClusteredMapView from 'react-native-map-clustering';

import { useTheme } from '@/contexts';
import { PickupMarker } from './pickup-marker';

export function PickupsMap({ pickups, initialRegion, onMarkerPress }) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <ClusteredMapView
        style={styles.map}
        initialRegion={initialRegion}
        provider={PROVIDER_DEFAULT}
        showsUserLocation
        showsMyLocationButton
        showsCompass
        clusterColor={colors.primary}
        clusterTextColor={colors.textOnPrimary}
        clusterFontFamily="System"
        radius={50}
        minZoom={1}
        maxZoom={20}
        extent={512}
        nodeSize={64}
      >
        {pickups.map((pickup) => (
          <PickupMarker
            key={pickup.id}
            pickup={pickup}
            onPress={() => onMarkerPress?.(pickup)}
          />
        ))}
      </ClusteredMapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
});
