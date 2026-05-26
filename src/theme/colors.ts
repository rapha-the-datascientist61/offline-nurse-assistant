export const colors = {
  primary: '#0F766E',
  primaryDark: '#115E59',
  primaryLight: '#5EEAD4',

  surface: '#FFFFFF',
  background: '#F8FAFC',
  border: '#E2E8F0',

  text: '#0F172A',
  textMuted: '#64748B',
  textInverse: '#FFFFFF',

  danger: '#DC2626',
  dangerSurface: '#FEE2E2',
  success: '#16A34A',
  warning: '#D97706',

  disabled: '#CBD5E1',
} as const;

export type ColorKey = keyof typeof colors;
