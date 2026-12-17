import { Pressable, StyleSheet, View } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { colors, radius, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';
import { formatMoney } from '@/shared/utils/money';

import { describeQuantity, itemTotal } from '../domain/calculations';
import type { ItemIssue, QuoteItem } from '../domain/quote';

const ISSUE_TEXT: Record<ItemIssue, string> = {
  'missing-price': 'Falta o preço. Toque para colocar.',
  'ambiguous-price': 'Confira: o preço é de cada um ou do total?',
  'ai-suggestion': 'A IA entendeu assim. Confira.',
};

interface ItemRowProps {
  item: QuoteItem;
  onPress: () => void;
}

export function ItemRow({ item, onPress }: ItemRowProps) {
  const { touch } = useDisplay();
  const showsQuantity = item.quantity !== 1 || item.unit !== '';
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { minHeight: touch },
        item.issue && styles.withIssue,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.main}>
        <AppText variant="bodyBold">{item.name}</AppText>
        {showsQuantity && (
          <AppText variant="small" color={colors.inkSoft}>
            {describeQuantity(item)} x {formatMoney(item.unitPrice)}
          </AppText>
        )}
        {item.issue && (
          <AppText variant="label" color={colors.warning}>
            {ISSUE_TEXT[item.issue]}
          </AppText>
        )}
      </View>
      <AppText variant="bodyBold">{formatMoney(itemTotal(item))}</AppText>
      <Icon name="pencil" size={17} color={colors.link} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  withIssue: {
    paddingHorizontal: spacing.md,
    borderBottomWidth: 0,
    borderRadius: radius.control,
    backgroundColor: colors.warningTint,
    marginVertical: spacing.xs,
  },
  pressed: { opacity: 0.6 },
  main: { flex: 1, gap: 2 },
});
