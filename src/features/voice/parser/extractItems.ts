import type { ItemIssue } from '@/features/quotes/domain/quote';
import { parseDecimal, type Cents } from '@/shared/utils/money';
import { capitalizeFirst, collapseSpaces, fold } from '@/shared/utils/text';

import { BOUNDARY } from './boundary';
import { findPrices } from './price';

export interface ParsedItem {
  /** Present when the item comes from a saved quote that is being changed. */
  id?: string;
  name: string;
  details: string;
  quantity: number;
  unit: string;
  unitPrice: Cents;
  issue?: ItemIssue;
}

/** Spoken unit -> how it is written on the quote. Longest names first. */
const UNITS: [pattern: string, unit: string][] = [
  ['metros? quadrados?|m2|m²', 'm²'],
  ['metros? cubicos?|m3|m³', 'm³'],
  ['metros?', 'm'],
  ['quilos?|kg', 'kg'],
  ['quilometros?|km', 'km'],
  ['litros?', 'litro'],
  ['horas?', 'hora'],
  ['diarias?', 'diária'],
  ['sacos?', 'saco'],
  ['caixas?', 'caixa'],
  ['latas?', 'lata'],
  ['rolos?', 'rolo'],
  ['barras?', 'barra'],
  ['pacotes?', 'pacote'],
];
const ANY_UNIT = UNITS.map(([pattern]) => pattern).join('|');

const LEADING_NOISE =
  /^(?:[\s,.;:¦-]+|(?:e|mais|tambem|depois|ai|entao|tem|com|vai|ter|os|as|o|a|uns|umas|sao|foi|item|itens|adiciona|coloca|poe|bota|anota|eu|quero|vou|fazer|vai ser|os servicos sao|el[ea] quer|(?:o |a )?cliente quer|quer)(?:\s+|$))+/;
const TRAILING_LINK =
  /(?:[\s,:]+(?:por|a|de|e|em|sai|saindo|custa|custando|cobro|cobrei|deu|da|fica|vai|ficar|sair|no|o|um|valor|preco|total|vou cobrar))+[\s,:]*$/;
const PER_UNIT = new RegExp(
  `^\\s*(?:cada(?: uma?)?|(?:o|a|por|cada)\\s+(?:${ANY_UNIT}|unidades?|pecas?|pontos?|dias?|par))(?!\\p{L})`,
  'u',
);
const IN_TOTAL = /^\s*(?:no total|ao todo|no todo|tudo|por tudo|total)(?!\p{L})/u;
const LEADING_QUANTITY = /^(\d+(?:,\d+)?|uma?|meio|meia)\s+/;
const MEASURE_UNIT = new RegExp(`^(?:${ANY_UNIT})(?!\\p{L})(?:\\s+d[eoa]s?\\s+)?\\s*`, 'u');
const EMBEDDED_MEASURE = new RegExp(
  `\\s+(?:de\\s+)?(\\d+(?:,\\d+)?)\\s+(${ANY_UNIT})(?!\\p{L})`,
  'u',
);
const TRAILING_CONNECTORS =
  /(?:[\s,.;]+(?:e|mais|com|também|aí|então|é isso|só isso|pronto))*[\s,.;]*$/i;
/** "Limpeza de 4 bancos a 40 reais cada": the quantity is in the middle of the name. */
const EMBEDDED_COUNT = /^(\p{L}.*?\sd[eoa]s?)\s+(\d+)\s+(?=\p{L})/u;
const MIN_UNPRICED_LENGTH = 4;

function unitFor(spoken: string): string {
  return UNITS.find(([pattern]) => new RegExp(`^(?:${pattern})$`).test(spoken))?.[1] ?? '';
}

function toQuantity(spoken: string): number {
  if (/^uma?$/.test(spoken)) return 1;
  if (/^mei[oa]$/.test(spoken)) return 0.5;
  return parseDecimal(spoken) || 1;
}

interface Subject {
  name: string;
  details: string;
  quantity: number;
  unit: string;
}

/** Splits "20 metros de cabo" into quantity, unit and what is being sold. */
function readSubject(raw: string): Subject {
  let text = collapseSpaces(raw.slice(LEADING_NOISE.exec(fold(raw))?.[0].length ?? 0));
  let quantity = 1;
  let unit = '';

  const leading = LEADING_QUANTITY.exec(fold(text));
  if (leading?.[1]) {
    quantity = toQuantity(leading[1]);
    text = text.slice(leading[0].length);
    const measure = MEASURE_UNIT.exec(fold(text));
    if (measure) {
      unit = unitFor(measure[0].replace(/\s+d[eoa]s?\s+$/, '').trim());
      text = text.slice(measure[0].length);
    }
  } else {
    const embedded = EMBEDDED_MEASURE.exec(fold(text));
    if (embedded?.[1] && embedded[2]) {
      quantity = toQuantity(embedded[1]);
      unit = unitFor(embedded[2]);
      text = text.slice(0, embedded.index) + text.slice(embedded.index + embedded[0].length);
    }
  }
  return { name: capitalizeFirst(collapseSpaces(text) || unit), details: '', quantity, unit };
}

/** Words between prices, split where another piece of the speech was removed. */
function lastClause(raw: string): { skipped: string[]; subject: string } {
  const clauses = raw.split(new RegExp(`${BOUNDARY}|\\.\\s`)).filter((part) => /\p{L}/u.test(part));
  return { skipped: clauses.slice(0, -1), subject: clauses[clauses.length - 1] ?? '' };
}

/** Keeps services mentioned without a price, so nothing the user said is silently lost. */
function unpricedItems(clauses: string[]): ParsedItem[] {
  return clauses
    .map((clause) => readSubject(clause.replace(TRAILING_CONNECTORS, '')))
    .filter((subject) => subject.name.length >= MIN_UNPRICED_LENGTH)
    .map((subject) => ({ ...subject, unitPrice: 0, issue: 'missing-price' as const }));
}

function priceItem(raw: string, amount: Cents, after: string): ParsedItem {
  const link = TRAILING_LINK.exec(fold(raw));
  const subjectText = link ? raw.slice(0, link.index) : raw;
  const subject = readSubject(subjectText);
  const linkWords = link?.[0] ?? '';

  const isPerUnit = PER_UNIT.test(after);

  const embedded = isPerUnit && subject.quantity === 1 && EMBEDDED_COUNT.exec(subject.name);
  if (embedded && embedded[1] && embedded[2]) {
    const name = `${embedded[1]} ${subject.name.slice(embedded[0].length)}`;
    return { ...subject, name, quantity: toQuantity(embedded[2]), unitPrice: amount };
  }
  if (isPerUnit || subject.quantity === 1) return { ...subject, unitPrice: amount };

  const saysTotal = IN_TOTAL.test(after) || /\b(?:por|total|deu|tudo)\b/.test(linkWords);
  if (saysTotal) {
    const unitPrice = amount / subject.quantity;
    if (Number.isInteger(unitPrice)) return { ...subject, unitPrice };
    // The price does not divide evenly: keep it whole instead of changing the total.
    const name = capitalizeFirst(collapseSpaces(subjectText.replace(LEADING_NOISE, '')));
    return { name, details: '', quantity: 1, unit: '', unitPrice: amount };
  }

  const saysUnit = /\b(?:a|de)\b/.test(linkWords);
  return saysUnit
    ? { ...subject, unitPrice: amount }
    : { ...subject, unitPrice: amount, issue: 'ambiguous-price' };
}

export function extractItems(text: string): ParsedItem[] {
  const folded = fold(text);
  const items: ParsedItem[] = [];
  let cursor = 0;

  for (const price of findPrices(folded)) {
    if (price.start < cursor) continue;
    const { skipped, subject } = lastClause(text.slice(cursor, price.start));
    const after = folded.slice(price.end);
    const suffix = PER_UNIT.exec(after) ?? IN_TOTAL.exec(after);
    items.push(...unpricedItems(skipped));
    const item = priceItem(subject, price.amount, after);
    if (item.name) items.push(item);
    cursor = price.end + (suffix?.[0].length ?? 0);
  }

  const { skipped, subject } = lastClause(text.slice(cursor));
  return [...items, ...unpricedItems([...skipped, subject])];
}
