import { useId, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, radius, spacing, textVariants, TOUCH_TARGET } from '@/shared/theme/theme';

import { AppText } from './AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  hint?: string;
  /** Draws attention to something that still needs to be filled in. */
  highlighted?: boolean;
}

export function TextField({ label, hint, highlighted, multiline, ...props }: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const labelId = useId();
  return (
    <View style={styles.wrapper}>
      <AppText variant="label" nativeID={labelId}>
        {label}
      </AppText>
      <TextInput
        aria-labelledby={labelId}
        accessibilityLabel={label}
        placeholderTextColor={colors.inkSoft}
        maxFontSizeMultiplier={1.5}
        multiline={multiline}
        {...props}
        onFocus={(event) => {
          setIsFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          setIsFocused(false);
          props.onBlur?.(event);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          highlighted && styles.highlighted,
          isFocused && styles.focused,
        ]}
      />
      {hint && (
        <AppText variant="small" color={colors.inkSoft}>
          {hint}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs + 2 },
  input: {
    ...textVariants.body,
    lineHeight: undefined,
    minHeight: TOUCH_TARGET - 4,
    color: colors.ink,
    backgroundColor: colors.paper,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  highlighted: { borderColor: colors.warning, backgroundColor: colors.warningTint },
  focused: { borderColor: colors.link },
});
