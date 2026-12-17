import { useId, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { colors, radius, spacing } from '@/shared/theme/theme';

import { AppText } from './AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  hint?: string;
  /** Draws attention to something that still needs to be filled in. */
  highlighted?: boolean;
}

export function TextField({ label, hint, highlighted, multiline, ...props }: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const { text, touch, outline, scale } = useDisplay();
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
          {
            fontFamily: text.body.fontFamily,
            fontSize: text.body.fontSize,
            minHeight: multiline ? scale(72) : touch,
            borderColor: outline,
          },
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
    color: colors.ink,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  multiline: { textAlignVertical: 'top' },
  highlighted: { borderColor: colors.warning, backgroundColor: colors.warningTint },
  focused: { borderColor: colors.link },
});
