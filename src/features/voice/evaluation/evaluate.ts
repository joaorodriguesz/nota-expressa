import type { Discount } from '@/features/quotes/domain/quote';
import { DEFAULT_TEMPLATES } from '@/features/templates/domain/defaultTemplates';
import { formatMoney } from '@/shared/utils/money';

import { interpretSpeech } from '../parser/interpretSpeech';
import { OTHER_TRADES } from './otherTrades';
import { CORPUS, type EvaluationCase } from './corpus';

type Category = 'client' | 'phone' | 'field' | 'discount' | 'item' | 'extra item';

export interface Mistake {
  category: Category;
  speech: string;
  expected: string;
  received: string;
}

export interface Report {
  checks: number;
  correct: number;
  accuracy: number;
  /** Quotes that came out entirely right, with nothing for the user to fix. */
  perfectQuotes: number;
  quotes: number;
  mistakes: Mistake[];
}

const describeDiscount = (discount: Discount | null): string => {
  if (!discount) return '';
  return discount.kind === 'percent' ? `${discount.percent}%` : formatMoney(discount.amount);
};

function checksFor({ templateId, speech, expected }: EvaluationCase): Mistake[] {
  const template = [...DEFAULT_TEMPLATES, ...OTHER_TRADES].find((item) => item.id === templateId);
  if (!template) throw new Error(`Unknown template ${templateId}`);
  const parsed = interpretSpeech(speech, template).speech;
  const spokenFields: Record<string, string> = { ...parsed.fields };
  parsed.extraFields.forEach((field) => (spokenFields[field.id] = field.defaultValue));
  const fieldIds = new Set([
    ...template.fields.map((field) => field.id),
    ...Object.keys(spokenFields),
    ...Object.keys(expected.fields ?? {}),
  ]);
  const row = (values: unknown[] | undefined) => values?.join(' | ') ?? '';
  const items = parsed.items.map((item) => [item.name, item.quantity, item.unitPrice]);

  const check = (category: Category, want = '', got: string | null = ''): Mistake => ({
    category,
    speech,
    expected: want,
    received: got ?? '',
  });
  return [
    check('client', expected.client, parsed.clientName),
    check('phone', expected.phone, parsed.clientPhone),
    check('discount', expected.discount, describeDiscount(parsed.discount)),
    ...[...fieldIds].map((id) => check('field', expected.fields?.[id], spokenFields[id])),
    ...expected.items.map((item, index) => check('item', row(item), row(items[index]))),
    ...items.slice(expected.items.length).map((item) => check('extra item', '', row(item))),
  ];
}

/** Every piece of data on every quote counts as one check, including fields that must stay empty. */
export function evaluate(corpus: EvaluationCase[] = CORPUS): Report {
  const perQuote = corpus.map(checksFor);
  const all = perQuote.flat();
  const isWrong = (check: Mistake) => check.expected !== check.received;
  const mistakes = all.filter(isWrong);
  return {
    checks: all.length,
    correct: all.length - mistakes.length,
    accuracy: (all.length - mistakes.length) / all.length,
    perfectQuotes: perQuote.filter((checks) => !checks.some(isWrong)).length,
    quotes: corpus.length,
    mistakes,
  };
}
