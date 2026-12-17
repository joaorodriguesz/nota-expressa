import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { colors, radius, spacing } from '@/shared/theme/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';

const palette: Record<
  ButtonVariant,
  { background: string; pressed: string; text: string; isOutlined?: boolean }
> = {
  primary: { background: colors.brand, pressed: colors.brandPressed, text: colors.onBrand },
  secondary: {
    background: colors.paper,
    pressed: colors.brandTint,
    text: colors.ink,
    isOutlined: true,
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
  const { touch, outline } = useDisplay();
  const tone = palette[variant];
  return (
    <Pressable
      role="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { minHeight: touch },
        { backgroundColor: pressed ? tone.pressed : tone.background },
        tone.isOutlined && { borderWidth: 1, borderColor: outline },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.control,
  },
  disabled: { opacity: 0.45 },
  label: { flexShrink: 1 },
});
