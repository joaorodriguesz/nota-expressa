import { StyleSheet, View } from 'react-native';

import { subtotal } from '@/features/quotes/domain/calculations';
import type { Template } from '@/features/templates/domain/template';
import { colors, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';
import { formatMoney } from '@/shared/utils/money';
import { formatPhone } from '@/shared/utils/phone';

import type { ParsedSpeech } from '../parser/parseSpeech';

interface Row {
  label: string;
  value: string;
}

function servicesSummary({ items }: ParsedSpeech): string {
  if (items.length === 0) return '';
  const total = subtotal(items.map((item) => ({ ...item, id: '' })));
  return `${items.map((item) => item.name).join(', ')} (${formatMoney(total)})`;
}

interface HeardChecklistProps {
  template: Template;
  speech: ParsedSpeech;
}

/** The quote filling itself in while the user talks. It also works as a reminder of what to say. */
export function HeardChecklist({ template, speech }: HeardChecklistProps) {
  const rows: Row[] = [
    { label: 'Cliente', value: speech.clientName ?? '' },
    { label: 'Telefone', value: formatPhone(speech.clientPhone ?? '') },
    ...template.fields
      .filter((field) => field.section === 'details')
      .map((field) => ({ label: field.label, value: speech.fields[field.id] ?? '' })),
    { label: 'Serviços e preços', value: servicesSummary(speech) },
    ...template.fields
      .filter(
        (field) => field.section !== 'details' && (!field.defaultValue || speech.fields[field.id]),
      )
      .map((field) => ({ label: field.label, value: speech.fields[field.id] ?? '' })),
  ];

  return (
    <View style={styles.list}>
      {rows.map(({ label, value }) => (
        <View key={label} style={styles.row}>
          <Icon
            name={value ? 'check-circle' : 'circle-outline'}
            color={value ? colors.link : colors.outline}
          />
          <AppText
            variant={value ? 'bodyBold' : 'body'}
            color={value ? colors.ink : colors.inkSoft}
            style={styles.text}
          >
            {value ? `${label}: ${value}` : label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm + 2 },
  row: { flexDirection: 'row', gap: spacing.md },
  text: { flex: 1 },
});
