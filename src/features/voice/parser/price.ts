import { parseMoney, type Cents } from '@/shared/utils/money';

const AMOUNT = '\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:,\\d{1,2})?';
const CURRENCY = '(?:reais|real|contos?|pilas?)';
const CENTS = '(?:\\s+e\\s+(\\d{1,2})(?:\\s+centavos|(?=\\s+cada\\b|\\s*[,.;¦]|\\s*$)))?';

/** Amounts that are certainly money: "R$ 150", "150 reais", "35 reais e 50 centavos". */
const STRONG = `r\\$\\s*(${AMOUNT})(?:\\s*${CURRENCY})?|(${AMOUNT})(?:\\s+e\\s+(\\d{2}))?\\s*${CURRENCY}\\b${CENTS}`;
/** Amounts said without "reais": "tomada a 25 cada", "troca do registro 80". */
const PLAIN_CENTS = `(?:\\s+e\\s+(\\d0|\\d5)(?=\\s+(?:cada|o metro|a hora|a unidade)\\b))?`;
const UNIT_HINT = 'cada|o metro|a hora|a unidade|a diaria|por metro|por hora';
const WEAK = `(?:\\b(?:a|por|custa|valor)\\s+)(${AMOUNT})${PLAIN_CENTS}(?=\\s+(?:${UNIT_HINT})\\b|\\s*[,.;¦](?!\\d)|\\s+(?:e|mais)\\s|\\s*$)|(${AMOUNT})(?=\\s+(?:${UNIT_HINT})\\b|\\s*[,;¦](?!\\d)|\\.\\s|\\.?\\s*$)`;

export interface Price {
  amount: Cents;
  start: number;
  end: number;
}

/** Finds every price in already folded text, from left to right. */
export function findPrices(folded: string): Price[] {
  const prices: Price[] = [];
  const pattern = new RegExp(`(?:${STRONG})|(?:${WEAK})`, 'g');
  for (const match of folded.matchAll(pattern)) {
    const [whole, withSymbol, withCurrency, decimals, cents, afterPreposition, plainCents, bare] =
      match;
    const base = withSymbol ?? withCurrency ?? afterPreposition ?? bare;
    if (!base) continue;
    // Keep the preposition outside the price: it tells unit price from total.
    const start =
      afterPreposition === undefined
        ? match.index
        : match.index + whole.lastIndexOf(afterPreposition);
    prices.push({
      amount: parseMoney(base) + Number(decimals ?? cents ?? plainCents ?? 0),
      start,
      end: match.index + whole.length,
    });
  }
  return prices;
}

export const hasPrice = (folded: string): boolean => findPrices(folded).length > 0;
