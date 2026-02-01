import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export const GRADIENT_COLORS = ['#0037FF', '#000000'];

export function GradientBackground({ children, style }) {
  return (
    <LinearGradient
      colors={GRADIENT_COLORS}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.gradient, style]}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
});
