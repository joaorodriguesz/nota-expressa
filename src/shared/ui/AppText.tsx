import { StyleSheet, Text, type TextProps } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { colors, type TextVariant } from '@/shared/theme/theme';

/** Lets people enlarge the system font without breaking the layout. */
const MAX_FONT_SCALE = 1.5;

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

export function AppText({
  variant = 'body',
  color = colors.ink,
  align = 'left',
  style,
  ...props
}: AppTextProps) {
  const { text } = useDisplay();
  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      {...props}
      style={[styles.base, text[variant], { color, textAlign: align }, style]}
    />
  );
}

const styles = StyleSheet.create({ base: { fontVariant: ['tabular-nums'] } });
