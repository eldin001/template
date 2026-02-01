import { StyleSheet, View, Pressable } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useTheme } from '@/contexts';

const themes = [
  { id: 'light', label: 'Chiaro', icon: 'sun.max.fill' },
  { id: 'dark', label: 'Scuro', icon: 'moon.fill' },
  { id: 'system', label: 'Sistema', icon: 'gear' },
];

export function ThemeSelector() {
  const { theme, setTheme, colors } = useTheme();

  return (
    <View style={[styles.container, styles.glassCard]}>
      <ThemedText style={[styles.title, { color: '#fff' }]}>
        Tema
      </ThemedText>
      <View style={styles.options}>
        {themes.map((t) => {
          const isSelected = theme === t.id;
          return (
            <Pressable
              key={t.id}
              style={[
                styles.option,
                { backgroundColor: 'rgba(255,255,255,0.08)' },
                isSelected && { backgroundColor: 'rgba(254, 152, 32, 0.25)' },
              ]}
              onPress={() => setTheme(t.id)}
            >
              <IconSymbol
                name={t.icon}
                size={22}
                color={isSelected ? colors.accent : 'rgba(255,255,255,0.6)'}
              />
              <ThemedText
                style={[
                  styles.optionLabel,
                  { color: isSelected ? colors.accent : 'rgba(255,255,255,0.6)' },
                ]}
              >
                {t.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 16,
  },
  glassCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  options: {
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 6,
  },
  optionLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
});
