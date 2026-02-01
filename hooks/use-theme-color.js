/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';

// Force light theme - change to useColorScheme() for system theme
const FORCE_THEME = 'light';

export function useThemeColor(props, colorName) {
  const theme = FORCE_THEME;
  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[theme][colorName];
  }
}
