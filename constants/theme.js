/**
 * Theme Configuration
 *
 * Uses brand colors from brand.js for consistent styling across the app.
 * Dark theme by default to match the modern app design.
 */

import { Platform } from 'react-native';

import { Brand } from './brand';

export const Colors = {
  light: {
    text: Brand.colors.textPrimary,
    textSecondary: Brand.colors.textSecondary,
    background: Brand.colors.background,
    surface: Brand.colors.surface,
    tint: Brand.colors.primary,
    icon: Brand.colors.icon,
    iconActive: Brand.colors.iconActive,
    border: Brand.colors.border,
    tabIconDefault: Brand.colors.icon,
    tabIconSelected: Brand.colors.primary,
  },
  dark: {
    text: Brand.colors.textPrimary,
    textSecondary: Brand.colors.textSecondary,
    background: Brand.colors.background,
    surface: Brand.colors.surface,
    tint: Brand.colors.primary,
    icon: Brand.colors.icon,
    iconActive: Brand.colors.iconActive,
    border: Brand.colors.border,
    tabIconDefault: Brand.colors.icon,
    tabIconSelected: Brand.colors.primary,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export { Brand };
