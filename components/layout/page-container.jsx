import { StyleSheet, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GradientBackground } from './gradient-background';

export function PageContainer({
  children,
  scrollable = false,
  padded = true,
  bottomPadding = 100,
  useGradient = true,
}) {
  const insets = useSafeAreaInsets();

  const contentStyle = [
    styles.content,
    padded && styles.padded,
    { paddingBottom: bottomPadding + insets.bottom },
  ];

  const Container = useGradient ? GradientBackground : View;

  if (scrollable) {
    return (
      <Container style={styles.container}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={contentStyle}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </Container>
    );
  }

  return (
    <Container style={styles.container}>
      <View style={contentStyle}>{children}</View>
    </Container>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  padded: {
    paddingHorizontal: 6,
    paddingTop: 16,
  },
});
