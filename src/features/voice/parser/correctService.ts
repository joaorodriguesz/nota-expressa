import { parseDecimal } from '@/shared/utils/money';
import { fold } from '@/shared/utils/text';

import type { ParsedItem } from './extractItems';
import { findPrices, hasPrice } from './price';
import type { ServiceRef } from './segments';

/** "O valor é", "fica por": words before a price that do not name a service. */
const PRICE_LEAD =
  /^(?:[\s,.:]|(?:o|a|e|eh|de|do|da|d[eo]|por|para|pra|agora|novo|valor|preco|custa|fica|ficou|vai ser|sao|e de|reais)(?![a-z]))*/;
const QUANTITY = /^[\s,.:]*(?:a )?quantidade(?: e| de| para| pra)?[\s:]+(\d+(?:,\d+)?)/;

const withoutIssue = ({ issue: _solved, ...item }: ParsedItem): ParsedItem => item;

/** The price in an answer that has nothing but a price, such as "o valor é 150 reais". */
function priceAlone(text: string): number | null {
  const folded = fold(text);
  const rest = folded.slice(PRICE_LEAD.exec(folded)?.[0].length ?? 0);
  if (!/^(?:r\$\s*)?\d/.test(rest)) return null;
  const price = findPrices(rest)[0];
  return price && !/[a-z]/.test(rest.slice(price.end)) && price.start <= 3 ? price.amount : null;
}

const indexOf = (ref: ServiceRef, items: ParsedItem[]): number => {
  if (ref === 'last') return items.length - 1;
  return ref === 'new' ? -1 : ref - 1;
};

const replaceAt = (items: ParsedItem[], index: number, item: ParsedItem) =>
  items.map((current, position) => (position === index ? item : current));

/** Mentioning a service again corrects it instead of charging it twice. */
export function addOrCorrect(items: ParsedItem[], spoken: ParsedItem): ParsedItem[] {
  const index = items.findIndex((item) => fold(item.name) === fold(spoken.name));
  if (index < 0) return [...items, spoken];
  return spoken.unitPrice > 0
    ? replaceAt(items, index, { ...withoutIssue(items[index] ?? spoken), ...withoutIssue(spoken) })
    : items;
}

const ERASE_NAMED =
  /(?:^|[\s,.;])(?:apagar?|remover?|tirar?|excluir?|deletar?|cancelar?) (?:(?:o|a|os|as|esse|essa) )?([^,.;\d]{4,})[\s,.;]*$/;

/** "Tira o polimento" removes a service by its name, as long as it is really on the quote. */
export function splitNamedErase(text: string): { before: string; target: string } | null {
  const match = ERASE_NAMED.exec(fold(text));
  return match?.[1] ? { before: text.slice(0, match.index), target: match[1].trim() } : null;
}

export function removeNamed(items: ParsedItem[], target: string): ParsedItem[] | null {
  const index =
    target === 'ultimo'
      ? items.length - 1
      : items.map((item) => fold(item.name).startsWith(target)).lastIndexOf(true);
  return index >= 0 ? items.filter((_, position) => position !== index) : null;
}

export function removeService(items: ParsedItem[], ref: ServiceRef): ParsedItem[] {
  const index = indexOf(ref, items);
  return items.filter((_, position) => position !== index);
}

/** "Polimento 450 reais, valor 120 reais": the second price belongs to a service left without one. */
function splitLatePrice(text: string): [string, string] | null {
  const start = [...fold(text).matchAll(/(?<![a-z])(?:o )?valor(?![a-z])/g)].at(-1)?.index ?? 0;
  const before = text.slice(0, start);
  return hasPrice(fold(before)) && priceAlone(text.slice(start)) !== null
    ? [before, text.slice(start)]
    : null;
}

/**
 * Applies what was said after "serviço N". A number that already exists corrects
 * that service: only the price, only the name or both.
 */
export function applyServiceAnswer(
  items: ParsedItem[],
  ref: ServiceRef,
  text: string,
  readItems: (text: string) => ParsedItem[],
): ParsedItem[] {
  const erase = splitNamedErase(text);
  if (erase) {
    const named = applyServiceAnswer(items, ref, erase.before, readItems);
    const kept = removeNamed(named, erase.target);
    if (kept) return kept;
  }
  const late = splitLatePrice(text);
  if (late) {
    const named = applyServiceAnswer(items, ref, late[0], readItems);
    return applyServiceAnswer(named, 'new', late[1], readItems);
  }

  const index = indexOf(ref, items);
  const existing = items[index];
  const price = priceAlone(text);

  if (price !== null) {
    const missing = items.map((item) => item.unitPrice === 0).lastIndexOf(true);
    const target = existing ? index : missing;
    const item = items[target];
    return item ? replaceAt(items, target, { ...withoutIssue(item), unitPrice: price }) : items;
  }
  const quantity = QUANTITY.exec(fold(text))?.[1];
  if (existing && quantity) {
    return replaceAt(items, index, { ...existing, quantity: parseDecimal(quantity) || 1 });
  }

  const [first, ...others] = readItems(text.replace(/^[\s,.:]*(?:para|pra|por|pro) /i, ''));
  if (!first) return items;
  if (!existing) {
    // "Serviço 1 pintura, serviço 2 pintura" are two services, because the numbers say so.
    const named = ref === 'new' ? addOrCorrect(items, first) : [...items, first];
    return others.reduce(addOrCorrect, named);
  }
  const corrected =
    first.unitPrice > 0
      ? { ...withoutIssue(existing), ...withoutIssue(first) }
      : { ...existing, name: first.name, details: first.details };
  return others.reduce(addOrCorrect, replaceAt(items, index, corrected));
}
