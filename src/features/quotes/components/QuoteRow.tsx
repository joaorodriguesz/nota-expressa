import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, shadow, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Avatar } from '@/shared/ui/Avatar';
import { Badge } from '@/shared/ui/Badge';
import { formatMoment } from '@/shared/utils/date';
import { formatMoney } from '@/shared/utils/money';

import { quoteTotal } from '../domain/calculations';
import { lastDelivery } from '../domain/history';
import type { Quote } from '../domain/quote';

export function QuoteRow({ quote, onPress }: { quote: Quote; onPress: () => void }) {
  const delivery = lastDelivery(quote);
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={quote.clientName} color={quote.color} />
      <View style={styles.body}>
        <View style={styles.line}>
          <AppText variant="bodyBold" style={styles.fill} numberOfLines={1}>
            {quote.clientName || 'Cliente sem nome'}
          </AppText>
          <AppText variant="bodyBold">{formatMoney(quoteTotal(quote))}</AppText>
        </View>
        <View style={styles.line}>
          <AppText variant="small" color={colors.inkSoft} style={styles.fill}>
            {delivery
              ? `Enviado ${formatMoment(delivery.sentAt)}`
              : `Gerado ${formatMoment(quote.createdAt)}`}
          </AppText>
          <Badge
            tone={delivery ? 'success' : 'warning'}
            label={delivery ? 'Enviado' : 'Não enviado'}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md + 2,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    boxShadow: shadow,
  },
  pressed: { opacity: 0.6 },
  body: { flex: 1, gap: spacing.xs },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
