import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { colors, radius, spacing } from '@/shared/theme/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

const tones = {
  warning: { background: colors.warningTint, text: colors.warning },
  success: { background: colors.successTint, text: colors.success },
  info: { background: colors.brandTint, text: colors.link },
} as const;

interface NoticeProps {
  tone: keyof typeof tones;
  icon: IconName;
  children: ReactNode;
  onPress?: () => void;
}

/** Short message that may also lead somewhere when tapped. */
export function Notice({ tone, icon, children, onPress }: NoticeProps) {
  const { touch } = useDisplay();
  const { background, text } = tones[tone];
  const content = (
    <>
      <Icon name={icon} color={text} />
      <AppText variant="bodyBold" color={text} style={styles.text}>
        {children}
      </AppText>
      {onPress && <Icon name="chevron-right" color={text} />}
    </>
  );
  const style = [styles.base, { minHeight: touch, backgroundColor: background }];
  return onPress ? (
    <Pressable role="button" onPress={onPress} style={style}>
      {content}
    </Pressable>
  ) : (
    <View style={style}>{content}</View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.control,
  },
  text: { flex: 1 },
});
