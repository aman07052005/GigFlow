import { MD3LightTheme } from 'react-native-paper';

export const palette = {
  canvas: '#F2F5F0',
  surface: '#FFFFFF',
  ink: '#142D24',
  muted: '#62756C',
  line: '#DCE5DE',
  forest: '#1A493B',
  deep: '#12382D',
  accent: '#C8F0A0',
  accentSoft: '#E2F3D5',
  pale: '#E9EFE9',
  danger: '#A33734',
  dangerSoft: '#FBE8E6',
  warning: '#80591D',
  warningSoft: '#FFF0D6',
};

export const theme = {
  ...MD3LightTheme,
  roundness: 5,
  colors: {
    ...MD3LightTheme.colors,
    primary: palette.forest,
    onPrimary: '#FFFFFF',
    primaryContainer: palette.accentSoft,
    onPrimaryContainer: palette.ink,
    secondary: '#537266',
    background: palette.canvas,
    surface: palette.surface,
    onSurface: palette.ink,
    onSurfaceVariant: palette.muted,
    error: palette.danger,
    outline: '#A8B8AE',
  },
};
