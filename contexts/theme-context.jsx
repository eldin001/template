import { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_STORAGE_KEY = '@mbe_theme';

// Colori per tema scuro
const darkColors = {
  // Primary - Blu (opaco)
  primary: '#3D50C8',
  primaryLight: '#5A6AD0',
  primaryDark: '#3040A0',

  // Accent - Arancione (opaco)
  accent: '#D4820A',
  accentLight: '#E09530',
  accentDark: '#B06A08',

  // Backgrounds
  background: '#010100',
  surface: '#252525',
  surfaceAlt: '#252525',
  elevated: '#303030',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#A1A1A1',
  textTertiary: '#666666',
  textOnPrimary: '#FFFFFF',

  // Semantic (opachi)
  success: '#2AAA7A',
  warning: '#D4820A',
  error: '#C93A3A',
  info: '#3D50C8',

  // UI
  border: '#333333',
  divider: '#262626',
  icon: '#888888',
  iconActive: '#fe9820',

  // Cards
  cardBackground: '#1A1A1A',
  cardHeader: '#485ff0',
  inputBackground: '#1F1F1F',

  // Status
  statusPending: '#333333',
  statusInProgress: '#485ff025',
  statusCompleted: '#34D39925',
  statusFailed: '#EF444425',
};

// Colori per tema chiaro
const lightColors = {
  // Primary - Blu
  primary: '#485ff0',
  primaryLight: '#6B7FF5',
  primaryDark: '#3A4DC0',

  // Accent - Arancione
  accent: '#fe9820',
  accentLight: '#FFAD4D',
  accentDark: '#E08010',

  // Backgrounds
  background: '#CFCFD3',
  surface: '#FFFFFF',
  surfaceAlt: '#F0F0F2',
  elevated: '#E8E8EC',

  // Text
  textPrimary: '#010100',
  textSecondary: '#505050',
  textTertiary: '#808080',
  textOnPrimary: '#FFFFFF',

  // Semantic
  success: '#22C55E',
  warning: '#fe9820',
  error: '#EF4444',
  info: '#485ff0',

  // UI
  border: '#D0D0D6',
  divider: '#E0E0E6',
  icon: '#606060',
  iconActive: '#fe9820',

  // Cards
  cardBackground: '#FFFFFF',
  cardHeader: '#485ff0',
  inputBackground: '#F0F0F5',

  // Status
  statusPending: '#D0D0D6',
  statusInProgress: '#485ff020',
  statusCompleted: '#22C55E20',
  statusFailed: '#EF444420',
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const systemColorScheme = useColorScheme();
  const [theme, setTheme] = useState('dark'); // 'light', 'dark', 'system'
  const [isLoading, setIsLoading] = useState(true);

  // Carica tema salvato
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme) {
          setTheme(savedTheme);
        }
      } catch (error) {
        console.log('Errore caricamento tema:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadTheme();
  }, []);

  // Salva tema quando cambia
  const changeTheme = async (newTheme) => {
    setTheme(newTheme);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme);
    } catch (error) {
      console.log('Errore salvataggio tema:', error);
    }
  };

  // Determina il tema effettivo
  const effectiveTheme = theme === 'system' ? systemColorScheme : theme;
  const isDark = effectiveTheme === 'dark';
  const colors = isDark ? darkColors : lightColors;

  const value = {
    theme,
    effectiveTheme,
    isDark,
    colors,
    setTheme: changeTheme,
    isLoading,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme deve essere usato dentro ThemeProvider');
  }
  return context;
}
