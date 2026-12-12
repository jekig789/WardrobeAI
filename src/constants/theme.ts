import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#111318',
    background: '#F7F7FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E7E9F0',
    textSecondary: '#5F6675',
    border: '#E3E6EE',
    accent: '#2563EB',
    accentSoft: '#DBEAFE',
    accentText: '#1D4ED8',
    success: '#059669',
    successSoft: '#D1FAE5',
    warning: '#D97706',
    warningSoft: '#FEF3C7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
  },
  dark: {
    text: '#F5F7FA',
    background: '#0D0F14',
    backgroundElement: '#171A22',
    backgroundSelected: '#252A36',
    textSecondary: '#9CA3B2',
    border: '#272C38',
    accent: '#60A5FA',
    accentSoft: '#1E2D4A',
    accentText: '#93C5FD',
    success: '#34D399',
    successSoft: '#123328',
    warning: '#FBBF24',
    warningSoft: '#3B2C12',
    danger: '#F87171',
    dangerSoft: '#3D1A1D',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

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
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
