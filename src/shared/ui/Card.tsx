import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  colors,
  radius,
  shadow,
  spacing,
  themeColors,
  type ThemeColor,
} from '@/shared/theme/theme';

interface CardProps {
  children: ReactNode;
  /** Optional colored strip at the top. Needs `color`. */
  header?: ReactNode;
  color?: ThemeColor;
}

export function Card({ children, header, color = 'black' }: CardProps) {
  return (
    <View style={styles.card}>
      {header && (
        <View style={[styles.header, { backgroundColor: themeColors[color].soft }]}>{header}</View>
      )}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    boxShadow: shadow,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderTopLeftRadius: radius.card - 1,
    borderTopRightRadius: radius.card - 1,
  },
  body: { padding: spacing.lg, gap: spacing.lg },
});
