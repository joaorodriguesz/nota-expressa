import { Pressable, StyleSheet, View } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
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
  const { touch } = useDisplay();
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
            style={[styles.option, { minHeight: touch - 6 }, isSelected && styles.selected]}
          >
            <AppText
              variant="label"
              align="center"
              color={isSelected ? colors.onBrand : colors.ink}
            >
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
  const { scale } = useDisplay();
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
              { width: scale(40), height: scale(40), backgroundColor: option.color },
              option.value === value && styles.swatchSelected,
            ]}
          >
            {option.value === value && (
              <View style={styles.check}>
                <Icon name="check-bold" size={14} color={colors.onDark} />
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
    gap: spacing.sm,
  },
  option: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    borderRadius: radius.control,
    backgroundColor: colors.muted,
  },
  selected: { backgroundColor: colors.brand },
  swatchField: { gap: spacing.sm },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  swatch: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
    borderWidth: 2,
    borderColor: colors.line,
  },
  swatchSelected: { borderColor: colors.ink, borderWidth: 3 },
  check: { borderRadius: radius.round, backgroundColor: colors.ink, padding: 3 },
});
