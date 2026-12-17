import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';
import { formatMoment } from '@/shared/utils/date';
import { formatMoney } from '@/shared/utils/money';
import { formatPhone } from '@/shared/utils/phone';

import type { Delivery, DeliveryChannel } from '../domain/quote';

const CHANNEL_NAME: Record<DeliveryChannel, string> = {
  'whatsapp-message': 'Mensagem',
  pdf: 'PDF',
};

/** To whom, when, how and for how much, most recent first. */
export function DeliveryList({ deliveries }: { deliveries: Delivery[] }) {
  return (
    <View style={styles.list}>
      {[...deliveries].reverse().map((delivery) => (
        <View key={delivery.id} style={styles.row}>
          <Icon name="check-all" color={colors.link} />
          <View style={styles.text}>
            <AppText variant="bodyBold">{delivery.recipientName || 'Cliente sem nome'}</AppText>
            {delivery.recipientPhone !== '' && (
              <AppText>{formatPhone(delivery.recipientPhone)}</AppText>
            )}
            <AppText color={colors.inkSoft}>
              {CHANNEL_NAME[delivery.channel]} {formatMoment(delivery.sentAt)},{' '}
              {formatMoney(delivery.total)}
            </AppText>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  text: { flex: 1 },
});
