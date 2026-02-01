import { StyleSheet, View, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function FloatingNavbar({ items, activeId }) {
  const { colors, isDark } = useTheme();

  return (
    <View style={styles.container}>
      <BlurView
        intensity={80}
        tint="dark"
        style={[styles.navbar, styles.glassNavbar]}
      >
        {items.map((item) => (
          <NavbarItem
            key={item.id}
            item={item}
            isActive={activeId === item.id}
          />
        ))}
      </BlurView>
    </View>
  );
}

function NavbarItem({ item, isActive }) {
  const scale = useSharedValue(1);
  const { colors } = useTheme();

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const color = isActive ? colors.accent : 'rgba(255,255,255,0.6)';

  return (
    <AnimatedPressable
      style={[
        styles.navItem,
        isActive && [styles.navItemActive, { backgroundColor: 'rgba(254, 152, 32, 0.2)' }],
        animatedStyle,
      ]}
      onPress={item.onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <IconSymbol name={item.icon} size={20} color={color} />
      {isActive && (
        <ThemedText style={[styles.navLabel, { color }]}>
          {item.label}
        </ThemedText>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 28,
    left: 16,
    right: 16,
    zIndex: 100,
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 32,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0037FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  glassNavbar: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.15)',
  },
  navItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 26,
    gap: 6,
  },
  navItemActive: {},
  navLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
});
