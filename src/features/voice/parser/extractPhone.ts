import { normalizePhone } from '@/shared/utils/phone';
import { fold } from '@/shared/utils/text';

import { cutOut, type Extraction } from './boundary';

const NAME = '(?:telefone|celular|whatsapp|whats|zap|fone|contato)';
/** "Conserto de telefone" is a service, so a phone right after "de" is not a label. */
const LABEL = new RegExp(
  `(?<!(?:de|do|um|meu) )(?<![a-z])(?:(?:o|e) )*(?:numero (?:de|do) )?${NAME}(?![a-z])`,
);
/** Words people put between the label and the number itself. */
const FILLER =
  /^(?:[\s:,.]|(?:numero|telefone|celular|whatsapp|contato|para|pra|de|del[ea]|do|da|cliente|e|eh|o|com|ddd)(?![a-z]))*/;
const DIGIT_GROUP =
  /^(?:[\s,.()+/-]|(?:e|ddd|numero|hifen|traco)(?![a-z]))*(\d+|(?:meia|uma?)(?![a-z\d]))/;
const BARE = /(?:\+?55\s?)?\(?\b\d{2}\)?\s?9?\s?\d{4}[\s-]?\d{4}\b/;
const CURRENCY_AHEAD = /^\s*(?:,\d{1,2}\s*)?(?:reais|real|contos?|cada)(?![a-z])/;

const MIN_DIGITS = 8;
const MAX_DIGITS = 11;

interface Group {
  digits: string;
  end: number;
  /** A comma or full stop came right before it. */
  isSeparated: boolean;
}

/** "meia" is how Brazilians say 6 in phone numbers. */
const toDigits = (spoken: string) => spoken.replace('meia', '6').replace(/uma?/, '1');

/** Reads every piece of number in a row, however the recognizer split them. */
function readGroups(folded: string, start: number): Group[] {
  const groups: Group[] = [];
  let cursor = start;
  for (;;) {
    const match = DIGIT_GROUP.exec(folded.slice(cursor));
    if (!match?.[1]) return groups;
    cursor += match[0].length;
    groups.push({
      digits: toDigits(match[1]),
      end: cursor,
      isSeparated: /^\s*[,.]/.test(match[0]),
    });
  }
}

const join = (groups: Group[]) => normalizePhone(groups.map((group) => group.digits).join(''));

/** A mobile has 9 digits and a landline 8, plus the area code. */
const isComplete = (digits: string): boolean =>
  digits.length === MAX_DIGITS ||
  (digits.length === 10 && digits[2] !== '9') ||
  (digits.length === 9 && digits[0] === '9') ||
  (digits.length === MIN_DIGITS && digits[0] !== '9');

/** Gives back trailing numbers that belong to the next item, as in "98765 4321, 3 tomadas". */
function withoutNextItem(groups: Group[], folded: string): Group[] {
  let kept = groups;
  while (kept.length > 1) {
    const last = kept[kept.length - 1]!;
    const shorter = kept.slice(0, -1);
    const isTooLong = join(kept).length > MAX_DIGITS;
    const isPrice = CURRENCY_AHEAD.test(folded.slice(last.end));
    const beforeLast = shorter[shorter.length - 1]!;
    const isQuantity =
      (last.isSeparated || beforeLast.digits.length >= 4 || join(shorter).length > MIN_DIGITS) &&
      last.digits.length <= 3 &&
      !isComplete(join(kept)) &&
      isComplete(join(shorter)) &&
      /^\s+[a-z]/.test(folded.slice(last.end));
    if (!isTooLong && !isPrice && !isQuantity) break;
    kept = shorter;
  }
  return kept;
}

function extractLabeled(text: string, folded: string): Extraction<string> | null {
  const label = LABEL.exec(folded);
  if (!label) return null;
  const labelEnd = label.index + label[0].length;
  const start = labelEnd + (FILLER.exec(folded.slice(labelEnd))?.[0].length ?? 0);
  const groups = withoutNextItem(readGroups(folded, start), folded);
  const last = groups[groups.length - 1];

  if (last && CURRENCY_AHEAD.test(folded.slice(last.end))) return null;
  const digits = join(groups);
  // An unfinished number is kept too: the user sees it and corrects it, instead of losing it.
  return {
    value: digits || null,
    rest: cutOut(text, label.index, last?.end ?? start),
  };
}

export function extractPhone(text: string): Extraction<string> {
  const folded = fold(text);
  const labeled = extractLabeled(text, folded);
  if (labeled) return labeled;

  const bare = BARE.exec(folded);
  const digits = normalizePhone(bare?.[0] ?? '');
  if (!bare || digits.length < MIN_DIGITS || digits.length > MAX_DIGITS) {
    return { value: null, rest: text };
  }
  return { value: digits, rest: cutOut(text, bare.index, bare.index + bare[0].length) };
}
