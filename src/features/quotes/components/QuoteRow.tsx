import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Avatar } from '@/shared/ui/Avatar';
import { Icon } from '@/shared/ui/Icon';
import { formatMoment } from '@/shared/utils/date';
import { formatMoney } from '@/shared/utils/money';

import { quoteTotal } from '../domain/calculations';
import { lastDelivery } from '../domain/history';
import type { Quote } from '../domain/quote';

export function QuoteRow({ quote, onPress }: { quote: Quote; onPress: () => void }) {
  const delivery = lastDelivery(quote);
  const statusColor = delivery ? colors.link : colors.warning;
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={quote.clientName} color={quote.color} />
      <View style={styles.body}>
        <View style={styles.top}>
          <AppText variant="button" style={styles.fill} numberOfLines={1}>
            {quote.clientName || 'Cliente sem nome'}
          </AppText>
          <AppText variant="button">{formatMoney(quoteTotal(quote))}</AppText>
        </View>
        <AppText color={colors.inkSoft}>Gerado {formatMoment(quote.createdAt)}</AppText>
        <View style={styles.status}>
          <Icon name={delivery ? 'check-all' : 'clock-outline'} size={22} color={statusColor} />
          <AppText variant="label" color={statusColor} style={styles.fill}>
            {delivery ? `Enviado ${formatMoment(delivery.sentAt)}` : 'Ainda não enviado'}
          </AppText>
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
    borderRadius: radius.control,
    backgroundColor: colors.paper,
  },
  pressed: { opacity: 0.6 },
  body: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', gap: spacing.md },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
