/** White surfaces, soft greens and a single strong green for actions. */
export const colors = {
  desk: '#FAFBFD',
  paper: '#FFFFFF',
  /** Quiet blocks inside a white card. */
  muted: '#F1F3F8',
  ink: '#12161D',
  inkSoft: '#555E6C',
  brand: '#178038',
  brandPressed: '#0F632A',
  onBrand: '#FFFFFF',
  /** Links, icons and outlines on light backgrounds. */
  link: '#178038',
  stage: '#042116',
  mic: '#06311A',
  onMic: '#A6EDB3',
  brandTint: '#DDF6E1',
  heroFrom: '#EAFBEF',
  heroTo: '#C4F1C9',
  line: '#E4E8EE',
  /** Thin outline of inputs and secondary buttons. */
  outlineSoft: '#CDD3DC',
  /** The same outline on the large display, dark enough to be seen by everyone. */
  outline: '#858E9C',
  success: '#0E6B2C',
  successTint: '#D2F5D8',
  warning: '#8A4200',
  warningTint: '#FFEACC',
  danger: '#B3203A',
  dangerTint: '#FCE1E6',
  onDark: '#FFFFFF',
} as const;

/**
 * Color the user picks for each template. "strong" paints the titles and table
 * of the PDF, always on a white page. "soft" paints the template in the app.
 */
export const themeColors = {
  violet: { strong: '#5A2D78', soft: '#E4E1FB', name: 'Roxo' },
  green: { strong: '#00683A', soft: '#D6F3E0', name: 'Verde' },
  blue: { strong: '#1F4FA8', soft: '#DAE8FF', name: 'Azul' },
  red: { strong: '#A3262F', soft: '#FFE0E1', name: 'Vermelho' },
  orange: { strong: '#9A4B00', soft: '#FFE8C7', name: 'Laranja' },
  pink: { strong: '#A0286A', soft: '#FFE0EE', name: 'Rosa' },
  black: { strong: '#22252E', soft: '#E8EBEF', name: 'Preto' },
} as const;

export type ThemeColor = keyof typeof themeColors;

export const fonts = {
  medium: 'PlusJakartaSans_500Medium',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

/** Sizes of the standard display. The large one, in display.ts, is derived from these. */
export const textVariants = {
  hero: { fontFamily: fonts.extraBold, fontSize: 24, lineHeight: 30 },
  title: { fontFamily: fonts.extraBold, fontSize: 20, lineHeight: 26 },
  heading: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  button: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 },
  bodyBold: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21 },
  label: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  badge: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
} as const;

export type TextVariant = keyof typeof textVariants;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { control: 10, card: 14, sheet: 20, round: 999 } as const;

export const shadow = '0 3px 12px rgba(18, 22, 29, 0.06)';
