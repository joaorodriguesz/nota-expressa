import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface ChoiceProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <View role="radiogroup" aria-label={label} style={styles.group}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={isSelected}
            onPress={() => onChange(option.value)}
            style={[styles.option, isSelected && styles.selected]}
          >
            <AppText variant="label" align="center" color={isSelected ? colors.onDark : colors.ink}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

interface SwatchesProps<T extends string> {
  label: string;
  options: { value: T; color: string; name: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function Swatches<T extends string>({ label, options, value, onChange }: SwatchesProps<T>) {
  return (
    <View style={styles.swatchField}>
      <AppText variant="label">{label}</AppText>
      <View role="radiogroup" aria-label={label} style={styles.swatches}>
        {options.map((option) => (
          <Pressable
            key={option.value}
            role="radio"
            aria-label={option.name}
            aria-checked={option.value === value}
            onPress={() => onChange(option.value)}
            style={[
              styles.swatch,
              { backgroundColor: option.color },
              option.value === value && styles.swatchSelected,
            ]}
          >
            {option.value === value && (
              <View style={styles.check}>
                <Icon name="check-bold" size={20} color={colors.onDark} />
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.control,
    backgroundColor: colors.brandTint,
  },
  option: {
    flex: 1,
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    borderRadius: radius.control - 4,
  },
  selected: { backgroundColor: colors.ink },
  swatchField: { gap: spacing.sm },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  swatch: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
    borderWidth: 2,
    borderColor: colors.line,
  },
  swatchSelected: { borderColor: colors.ink, borderWidth: 3 },
  check: { borderRadius: radius.round, backgroundColor: colors.ink, padding: 3 },
});
