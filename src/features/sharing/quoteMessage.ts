import type { Profile } from '@/features/profile/profileStore';
import {
  describeQuantity,
  discountAmount,
  itemTotal,
  quoteTotal,
} from '@/features/quotes/domain/calculations';
import type { Quote } from '@/features/quotes/domain/quote';
import { formatDocument } from '@/shared/utils/document';
import { formatDate } from '@/shared/utils/date';
import { formatMoney } from '@/shared/utils/money';
import { formatPhone } from '@/shared/utils/phone';

/** Plain text with WhatsApp formatting (*bold*). */
export function buildQuoteMessage(quote: Quote, profile: Profile): string {
  const items = quote.items.map((item) => {
    const detail =
      item.quantity === 1 && !item.unit
        ? ''
        : `\n   ${describeQuantity(item)} x ${formatMoney(item.unitPrice)}`;
    return `• ${item.name}: ${formatMoney(itemTotal(item))}${detail}`;
  });
  const discount = discountAmount(quote.items, quote.discount);
  const fields = quote.fields
    .filter((field) => field.value.trim())
    .map((field) => `*${field.label}:* ${field.value}`);
  if (profile.pixKey.trim()) fields.unshift(`*Chave Pix:* ${profile.pixKey}`);
  const signature = [
    profile.businessName,
    formatDocument(profile.document),
    formatPhone(profile.phone),
  ].filter(Boolean);

  const sections = [
    [
      `*Orçamento nº ${quote.code}*`,
      `Data: ${formatDate(quote.createdAt)}`,
      quote.clientName && `Cliente: ${quote.clientName}`,
    ],
    items,
    [
      discount > 0 && `Desconto: ${formatMoney(discount)}`,
      `*Total: ${formatMoney(quoteTotal(quote))}*`,
    ],
    fields,
    signature,
  ];
  return sections
    .map((lines) => lines.filter(Boolean).join('\n'))
    .filter(Boolean)
    .join('\n\n');
}
