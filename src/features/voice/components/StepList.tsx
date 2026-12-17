import { Pressable, StyleSheet, View } from 'react-native';

import { describeQuantity, itemTotal } from '@/features/quotes/domain/calculations';
import type { Template } from '@/features/templates/domain/template';
import { useDisplay } from '@/shared/theme/display';
import { colors, radius, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';
import { formatMoney } from '@/shared/utils/money';
import { formatPhone } from '@/shared/utils/phone';

import type { ParsedItem } from '../parser/extractItems';
import type { ParsedSpeech } from '../parser/parseSpeech';
import type { Step } from '../parser/steps';

interface StepListProps {
  steps: Step[];
  currentStepId: string;
  speech: ParsedSpeech;
  template: Template;
  /** Same effect as saying the name of the step. */
  onSelect: (step: Step) => void;
}

/** The quote filling itself in, with the step the app is listening to highlighted. */
export function StepList({ steps, currentStepId, speech, template, onSelect }: StepListProps) {
  const { scale } = useDisplay();
  const yearId = template.fields.find((field) => field.kind === 'year')?.id;

  const valueOf = (step: Step): string => {
    if (step.kind === 'client') return speech.clientName ?? '';
    if (step.kind === 'phone') return formatPhone(speech.clientPhone ?? '');
    if (step.kind === 'services') return '';
    const value = speech.fields[step.id] ?? '';
    const year = step.kind === 'vehicle' && yearId ? speech.fields[yearId] : undefined;
    return [value, year].filter(Boolean).join(' ');
  };

  return (
    <View>
      {steps.map((step) => {
        const isCurrent = step.id === currentStepId;
        const value = valueOf(step);
        const isDone = value !== '' || (step.kind === 'services' && speech.items.length > 0);
        return (
          <Pressable
            key={step.id}
            role="button"
            aria-label={`${step.label}${value ? `: ${value}` : ''}`}
            aria-current={isCurrent ? 'step' : undefined}
            onPress={() => onSelect(step)}
            style={[styles.row, { minHeight: scale(36) }, isCurrent && styles.current]}
          >
            <Icon
              name={isCurrent ? 'microphone' : isDone ? 'check-circle' : 'circle-outline'}
              color={isDone || isCurrent ? colors.link : colors.outline}
            />
            <View style={styles.content}>
              <View style={styles.line}>
                <AppText
                  variant={isCurrent && !value ? 'bodyBold' : 'body'}
                  color={isCurrent ? colors.ink : colors.inkSoft}
                >
                  {step.label}
                </AppText>
                {value !== '' && (
                  <AppText variant="bodyBold" align="right" style={styles.value}>
                    {value}
                  </AppText>
                )}
              </View>
              {step.kind === 'services' && speech.items.map(renderService)}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const renderService = (item: ParsedItem, index: number) => (
  <View key={index} style={styles.line}>
    <AppText variant="bodyBold" style={styles.service}>
      {index + 1}. {item.name}
      {item.quantity === 1 ? '' : ` (${describeQuantity(item)})`}
    </AppText>
    <AppText variant="bodyBold" color={item.unitPrice ? colors.ink : colors.warning}>
      {item.unitPrice ? formatMoney(itemTotal({ ...item, id: '' })) : 'Falta o preço'}
    </AppText>
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm - 1,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.control,
  },
  current: { backgroundColor: colors.brandTint },
  content: { flex: 1, gap: spacing.xs },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  value: { flex: 1 },
  service: { flex: 1 },
});
