import type { Cents } from '@/shared/utils/money';

import type { Discount, Quote, QuoteItem } from './quote';

export const itemTotal = (item: QuoteItem): Cents => Math.round(item.quantity * item.unitPrice);

export const subtotal = (items: QuoteItem[]): Cents =>
  items.reduce((sum, item) => sum + itemTotal(item), 0);

/** A discount never exceeds the subtotal, so a quote cannot go negative. */
export function discountAmount(items: QuoteItem[], discount: Discount | null): Cents {
  if (!discount) return 0;
  const base = subtotal(items);
  const amount =
    discount.kind === 'amount' ? discount.amount : Math.round((base * discount.percent) / 100);
  return Math.min(Math.max(amount, 0), base);
}

export const quoteTotal = (quote: Pick<Quote, 'items' | 'discount'>): Cents =>
  subtotal(quote.items) - discountAmount(quote.items, quote.discount);

export const formatQuantity = (quantity: number): string => String(quantity).replace('.', ',');

/** "3", "40 m²" or "2 horas". */
export function describeQuantity(item: Pick<QuoteItem, 'quantity' | 'unit'>): string {
  const amount = formatQuantity(item.quantity);
  if (!item.unit) return amount;
  const isSymbol = /^(m|m²|m³|kg|km|cm)$/.test(item.unit);
  const unit = isSymbol || item.quantity <= 1 ? item.unit : `${item.unit}s`;
  return `${amount} ${unit}`;
}
