import { fold } from '@/shared/utils/text';
import { onlyDigits } from '@/shared/utils/phone';

import type { Delivery, Quote } from './quote';

export type HistoryFilter = 'all' | 'sent' | 'pending';

export const isSent = (quote: Quote): boolean => quote.deliveries.length > 0;

export const lastDelivery = (quote: Quote): Delivery | undefined =>
  quote.deliveries[quote.deliveries.length - 1];

/** Filters by status and by anything a person would remember: name, phone, code or service. */
export function searchQuotes(quotes: Quote[], query: string, filter: HistoryFilter): Quote[] {
  const text = fold(query.trim());
  const digits = onlyDigits(query);
  return quotes
    .filter((quote) => filter === 'all' || isSent(quote) === (filter === 'sent'))
    .filter((quote) => {
      if (!text) return true;
      const names = [
        quote.clientName,
        quote.templateName,
        ...quote.items.map((item) => item.name),
        ...quote.deliveries.map((delivery) => delivery.recipientName),
      ];
      const matchesPhone = digits.length >= 4 && quote.clientPhone.includes(digits);
      return (
        matchesPhone ||
        fold(quote.code).startsWith(text) ||
        names.some((name) => fold(name).includes(text))
      );
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
