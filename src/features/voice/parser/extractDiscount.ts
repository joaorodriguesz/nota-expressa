import type { Discount } from '@/features/quotes/domain/quote';
import { parseDecimal, parseMoney } from '@/shared/utils/money';
import { fold } from '@/shared/utils/text';

import { cutOut, type Extraction } from './boundary';

const LEAD = '(?:(?:e|com|dou|da|dar|dando|menos|tem|mais)\\s+)*(?:um\\s+|uns\\s+)?';
const VALUE = '(?:r\\$\\s*)?(\\d[\\d.,]*\\d|\\d)\\s*(%|por cento|reais|real)?';
const PATTERNS = [
  new RegExp(`\\b${LEAD}descontos?\\s*(?:de|e|:)?\\s*${VALUE}`),
  new RegExp(`\\b${LEAD}(?:de\\s+)?${VALUE}\\s+de\\s+desconto`),
];

export function extractDiscount(text: string): Extraction<Discount> {
  const folded = fold(text);
  for (const pattern of PATTERNS) {
    const match = pattern.exec(folded);
    const amount = match?.[1];
    if (!match || !amount) continue;
    const isPercent = match[2] === '%' || match[2] === 'por cento';
    const value: Discount = isPercent
      ? { kind: 'percent', percent: Math.min(parseDecimal(amount), 100) }
      : { kind: 'amount', amount: parseMoney(amount) };
    return { value, rest: cutOut(text, match.index, match.index + match[0].length) };
  }
  return { value: null, rest: text };
}
