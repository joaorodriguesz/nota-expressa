import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme/theme';

import { AppText } from './AppText';

const tones = {
  success: { background: colors.successTint, text: colors.success },
  warning: { background: colors.warningTint, text: colors.warning },
} as const;

export function Badge({ tone, label }: { tone: keyof typeof tones; label: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: tones[tone].background }]}>
      <AppText variant="badge" color={tones[tone].text}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: spacing.sm + 2, paddingVertical: 3, borderRadius: radius.round },
});
