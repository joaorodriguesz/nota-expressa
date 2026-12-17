import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing, TOUCH_TARGET } from '@/shared/theme/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';

const palette: Record<
  ButtonVariant,
  { background: string; pressed: string; text: string; border?: string }
> = {
  primary: { background: colors.brand, pressed: colors.brandPressed, text: colors.onBrand },
  secondary: {
    background: colors.paper,
    pressed: colors.brandTint,
    text: colors.ink,
    border: colors.outline,
  },
  quiet: { background: 'transparent', pressed: colors.brandTint, text: colors.link },
  danger: { background: 'transparent', pressed: colors.dangerTint, text: colors.danger },
};

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: ButtonProps) {
  const tone = palette[variant];
  return (
    <Pressable
      role="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: pressed ? tone.pressed : tone.background },
        tone.border ? { borderWidth: 1.5, borderColor: tone.border } : null,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon && <Icon name={icon} color={tone.text} />}
      <AppText variant="button" color={tone.text} align="center" style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.control,
  },
  disabled: { opacity: 0.45 },
  label: { flexShrink: 1 },
});
