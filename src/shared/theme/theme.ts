/**
 * Bright green and black come from the app icon. Text never uses the bright
 * green: it is a fill for actions, always under black letters.
 */
export const colors = {
  desk: '#F3F5F4',
  paper: '#FFFFFF',
  ink: '#0F1012',
  inkSoft: '#4F5753',
  brand: '#1FD65A',
  brandPressed: '#12AE45',
  onBrand: '#0F1012',
  /** Dark green for links, icons and outlines on light backgrounds. */
  link: '#006338',
  stage: '#04301F',
  brandTint: '#D3F5DD',
  line: '#DDE3E0',
  /** Input borders, dark enough to be seen by everyone. */
  outline: '#7E8A84',
  success: '#006338',
  successTint: '#D3F5DD',
  warning: '#7A4300',
  warningTint: '#FFE9BF',
  danger: '#B3203A',
  dangerTint: '#FCE1E6',
  onDark: '#FFFFFF',
  onDarkSoft: '#BFE3CE',
} as const;

/**
 * Color the user picks for each template. "strong" paints the titles and table
 * of the PDF, always on a white page. "soft" paints the template in the app.
 */
export const themeColors = {
  violet: { strong: '#5A2D78', soft: '#DCC8F5', name: 'Roxo' },
  green: { strong: '#00683A', soft: '#B4E5CB', name: 'Verde' },
  blue: { strong: '#1F4FA8', soft: '#B5D3FF', name: 'Azul' },
  red: { strong: '#A3262F', soft: '#FFC4C6', name: 'Vermelho' },
  orange: { strong: '#9A4B00', soft: '#FFD28A', name: 'Laranja' },
  pink: { strong: '#A0286A', soft: '#FFC3DE', name: 'Rosa' },
  black: { strong: '#22252E', soft: '#D5D9DE', name: 'Preto' },
} as const;

export type ThemeColor = keyof typeof themeColors;

export const fonts = {
  display: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  body: 'HankenGrotesk_500Medium',
  bodyBold: 'HankenGrotesk_700Bold',
} as const;

/** Sizes start large on purpose: the audience includes people who struggle with small print. */
export const textVariants = {
  hero: { fontFamily: fonts.displayHeavy, fontSize: 36, lineHeight: 40 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 33 },
  heading: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  button: { fontFamily: fonts.bodyBold, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.body, fontSize: 18, lineHeight: 26 },
  bodyBold: { fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 26 },
  label: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
} as const;

export type TextVariant = keyof typeof textVariants;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { control: 14, sheet: 24, round: 999 } as const;

/** Minimum height of anything tappable. */
export const TOUCH_TARGET = 60;
