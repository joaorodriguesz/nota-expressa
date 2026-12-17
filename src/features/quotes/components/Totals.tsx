import { Pressable, StyleSheet, View } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { colors, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';
import { formatMoney } from '@/shared/utils/money';

import { discountAmount, quoteTotal, subtotal } from '../domain/calculations';
import type { Quote } from '../domain/quote';

interface TotalsProps {
  quote: Quote;
  /** Omit to show the totals without letting the discount be changed. */
  onEditDiscount?: () => void;
  accent?: string;
}

export function Totals({ quote, onEditDiscount, accent }: TotalsProps) {
  const { touch } = useDisplay();
  const discount = discountAmount(quote.items, quote.discount);
  const percent =
    quote.discount?.kind === 'percent'
      ? ` (${String(quote.discount.percent).replace('.', ',')}%)`
      : '';
  return (
    <View>
      {discount > 0 && <Line label="Subtotal" value={formatMoney(subtotal(quote.items))} />}
      {onEditDiscount ? (
        <Pressable
          role="button"
          onPress={onEditDiscount}
          style={[styles.discount, { minHeight: touch }]}
        >
          <AppText variant="bodyBold" color={colors.link} style={styles.fill}>
            {discount > 0 ? `Desconto${percent}` : 'Dar desconto'}
          </AppText>
          {discount > 0 && <AppText variant="bodyBold">- {formatMoney(discount)}</AppText>}
          <Icon name={discount > 0 ? 'pencil' : 'plus'} size={17} color={colors.link} />
        </Pressable>
      ) : (
        discount > 0 && <Line label={`Desconto${percent}`} value={`- ${formatMoney(discount)}`} />
      )}
      <View style={styles.line}>
        <AppText variant="heading" style={styles.fill}>
          Total
        </AppText>
        <AppText variant="title" color={accent}>
          {formatMoney(quoteTotal(quote))}
        </AppText>
      </View>
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <AppText style={styles.fill}>{label}</AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  discount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});
