import { StyleSheet, View } from 'react-native';

import type { Profile } from '@/features/profile/profileStore';
import type { FieldSection } from '@/features/templates/domain/template';
import { colors, radius, shadow, spacing, themeColors } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { formatDate } from '@/shared/utils/date';
import { formatDocument } from '@/shared/utils/document';
import { formatMoney } from '@/shared/utils/money';
import { formatPhone } from '@/shared/utils/phone';

import { describeQuantity, itemTotal } from '../domain/calculations';
import type { Quote } from '../domain/quote';
import { Totals } from './Totals';

interface QuotePaperProps {
  quote: Quote;
  profile: Profile;
}

/** The quote as the client will see it: same content and color as the PDF, in phone-sized text. */
export function QuotePaper({ quote, profile }: QuotePaperProps) {
  const accent = themeColors[quote.color].strong;
  const company = [formatDocument(profile.document), formatPhone(profile.phone)].filter(Boolean);
  const fieldsIn = (section: FieldSection) =>
    quote.fields.filter((field) => field.section === section && field.value.trim());

  return (
    <View style={styles.paper}>
      <View style={[styles.header, { borderBottomColor: accent }]}>
        <AppText variant="title" color={accent}>
          {profile.businessName || 'Orçamento'}
        </AppText>
        {company.length > 0 && <AppText variant="small">{company.join('  ')}</AppText>}
        <AppText variant="small" color={colors.inkSoft}>
          Nº {quote.code}, {formatDate(quote.createdAt)}
        </AppText>
      </View>

      <View style={styles.section}>
        <Info label="Cliente" value={quote.clientName || 'Não informado'} />
        {quote.clientPhone !== '' && (
          <Info label="Telefone" value={formatPhone(quote.clientPhone)} />
        )}
        {fieldsIn('details').map((field) => (
          <Info key={field.id} label={field.label} value={field.value} />
        ))}
      </View>

      <View>
        <View style={[styles.band, { backgroundColor: accent }]}>
          <AppText variant="label" color={colors.onDark}>
            Serviços
          </AppText>
        </View>
        {quote.items.map((item) => (
          <View key={item.id} style={styles.item}>
            <View style={styles.itemText}>
              <AppText variant="bodyBold">{item.name}</AppText>
              {item.details !== '' && (
                <AppText variant="small" color={colors.inkSoft}>
                  {item.details}
                </AppText>
              )}
              {(item.quantity !== 1 || item.unit !== '') && (
                <AppText variant="small">
                  {describeQuantity(item)} x {formatMoney(item.unitPrice)}
                </AppText>
              )}
            </View>
            <AppText variant="bodyBold">{formatMoney(itemTotal(item))}</AppText>
          </View>
        ))}
        <Totals quote={quote} accent={accent} />
      </View>

      <View style={styles.section}>
        {profile.pixKey.trim() !== '' && <Info label="Chave Pix" value={profile.pixKey} />}
        {[...fieldsIn('conditions'), ...fieldsIn('header')].map((field) => (
          <Info key={field.id} label={field.label} value={field.value} />
        ))}
      </View>
    </View>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <AppText variant="label">{label}</AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    padding: spacing.lg,
    gap: spacing.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    boxShadow: shadow,
  },
  header: { gap: 2, paddingBottom: spacing.md, borderBottomWidth: 3 },
  section: { gap: spacing.md },
  band: { borderRadius: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  item: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  itemText: { flex: 1, gap: 2 },
});
