import { colors } from './colors';
import { spacing, radius, minTouchTarget } from './spacing';
import { typography } from './typography';

export const theme = {
  colors,
  spacing,
  radius,
  typography,
  minTouchTarget,
} as const;

export type Theme = typeof theme;

export { colors, spacing, radius, typography, minTouchTarget };
