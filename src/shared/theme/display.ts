import { createPersistentStore, useStore } from '@/shared/storage/persistentStore';

import { colors, textVariants, type TextVariant } from './theme';

type TextStyles = Record<TextVariant, { fontFamily: string; fontSize: number; lineHeight: number }>;

export interface Display {
  isLarge: boolean;
  text: TextStyles;
  /** Minimum height of anything tappable. */
  touch: number;
  /** Outline of inputs and secondary buttons. */
  outline: string;
  /** Adapts a size written for the standard display. */
  scale(size: number): number;
}

const LARGE_FACTOR = 1.25;

const enlarge = (size: number) => Math.round(size * LARGE_FACTOR);

const largeText = Object.fromEntries(
  Object.entries(textVariants).map(([name, style]) => [
    name,
    { ...style, fontSize: enlarge(style.fontSize), lineHeight: enlarge(style.lineHeight) },
  ]),
) as TextStyles;

const standard: Display = {
  isLarge: false,
  text: textVariants,
  touch: 46,
  outline: colors.outlineSoft,
  scale: (size) => size,
};

/** Bigger letters and buttons with stronger outlines, for whoever finds the standard one small. */
const large: Display = {
  isLarge: true,
  text: largeText,
  touch: 60,
  outline: colors.outline,
  scale: enlarge,
};

export const displayStore = createPersistentStore({
  key: 'express-note/display',
  initial: { isLarge: false },
});

export const useDisplay = (): Display => (useStore(displayStore).isLarge ? large : standard);

export const setLargeDisplay = (isLarge: boolean) => displayStore.update(() => ({ isLarge }));
