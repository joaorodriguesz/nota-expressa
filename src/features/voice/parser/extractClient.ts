import { capitalizeFirst, fold } from '@/shared/utils/text';

import { BOUNDARY, cutOut, type Extraction } from './boundary';

const TRIGGERS = [
  /\b(?:o |a )?(?:nome d[oa] )?cliente(?: e| se chama)?(?: o| a)?[:\s]+/,
  /\b(?:orcamento|nota|pedido|proposta)(?: de servico)?(?: ai| aqui| novo| nova)? (?:e )?(?:para|pra|pro|do|da|de)(?: o| a)?(?: cliente)?\s+/,
  /^\s*(?:(?:entao|oi|ola|opa|bom dia|boa tarde|boa noite)[\s,.]+)*(?:e )?(?:para|pra|pro)(?: o| a)?(?: cliente)?\s+/,
];
const TITLES = new Set(['seu', 'dona', 'senhor', 'senhora', 'doutor', 'doutora', 'dr', 'dra']);
const CONNECTORS = new Set(['da', 'de', 'do', 'das', 'dos']);
const MAX_NAME_WORDS = 5;
/** Without capital letters to rely on, a name is assumed to be at most this long. */
const MAX_LOWERCASE_WORDS = 2;
const SERVICE_WORD =
  /(?:(?:cao|coes|gem|uras?|mento)|^(?:servicos?|troca|reforma|conserto|revisao|limpeza|mao|obra|material|reparo|montagem|com|e|mais|que|vai|quer|um|uma|o|a|os|as|no|na|em|para))$/;

export const formatPersonName = (words: string[]): string =>
  words
    .map((word) => (CONNECTORS.has(fold(word)) ? word.toLowerCase() : capitalizeFirst(word)))
    .join(' ');

/** Reads a person's name from the start of the text, returning how many characters it took. */
function readName(text: string): { name: string; length: number } {
  const words = [...text.matchAll(/[^\s]+/g)];
  const taken: string[] = [];
  let length = 0;
  let plainWords = 0;
  const firstName = words.find((word) => !TITLES.has(fold(word[0]).replace('.', '')));
  const isCapitalized = /^\p{Lu}/u.test(firstName?.[0] ?? '');

  for (const word of words) {
    const raw = word[0];
    if (raw === BOUNDARY || !/^\p{L}/u.test(raw) || taken.length >= MAX_NAME_WORDS) break;
    const bare = raw.replace(/[.,;:]+$/, '');
    const folded = fold(bare);
    const isTitle = TITLES.has(folded) && taken.length === 0;
    const isConnector = CONNECTORS.has(folded) && taken.length > 0;

    if (!isTitle && !isConnector) {
      if (isCapitalized ? !/^\p{Lu}/u.test(bare) : SERVICE_WORD.test(folded)) break;
      plainWords += 1;
      if (!isCapitalized && plainWords > MAX_LOWERCASE_WORDS) break;
    }
    taken.push(bare);
    length = word.index + raw.length;
    if (bare !== raw && !isTitle) break;
  }

  while (taken.length && CONNECTORS.has(fold(taken[taken.length - 1] ?? ''))) taken.pop();
  return { name: formatPersonName(taken), length };
}

export function extractClient(text: string): Extraction<string> {
  const folded = fold(text);
  for (const trigger of TRIGGERS) {
    const match = trigger.exec(folded);
    if (!match) continue;
    const nameStart = match.index + match[0].length;
    const { name, length } = readName(text.slice(nameStart));
    if (name) return { value: name, rest: cutOut(text, 0, nameStart + length).trim() };
  }
  return { value: null, rest: text };
}
