import { fold } from '@/shared/utils/text';

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  onze: 11,
  doze: 12,
  treze: 13,
  quatorze: 14,
  catorze: 14,
  quinze: 15,
  dezesseis: 16,
  dezessete: 17,
  dezoito: 18,
  dezenove: 19,
  vinte: 20,
  trinta: 30,
  quarenta: 40,
  cinquenta: 50,
  sessenta: 60,
  setenta: 70,
  oitenta: 80,
  noventa: 90,
  cem: 100,
  cento: 100,
  duzentos: 200,
  duzentas: 200,
  trezentos: 300,
  trezentas: 300,
  quatrocentos: 400,
  quatrocentas: 400,
  quinhentos: 500,
  quinhentas: 500,
  seiscentos: 600,
  seiscentas: 600,
  setecentos: 700,
  setecentas: 700,
  oitocentos: 800,
  oitocentas: 800,
  novecentos: 900,
  novecentas: 900,
};
const THOUSAND = 'mil';

/** What may still follow: after "cento" only values below 100, after "vinte" only below 10. */
function roomAfter(value: number): number {
  if (value >= 100) return 100;
  return value >= 20 ? 10 : 0;
}

/** Speech engines mix both forms ("2 mil e 500"), so digits may take part in a number too. */
function valueOf(word: string): number | undefined {
  return /^\d{1,3}$/.test(word) ? Number(word) : NUMBER_WORDS[word];
}

interface SpokenNumber {
  value: number;
  /** Index of the first token after the number. */
  end: number;
}

/** Reads the longest number starting at `start`. Tokens alternate with whitespace tokens. */
function readNumber(tokens: string[], start: number): SpokenNumber | null {
  const wordAt = (index: number) => fold(tokens[index] ?? '');
  const first = wordAt(start);
  let total = 0;
  let group = 0;
  let room = 0;

  if (first === THOUSAND) {
    total = 1000;
    room = 1000;
  } else {
    const value = valueOf(first);
    if (value === undefined) return null;
    group = value;
    room = /^\d/.test(first) ? 0 : roomAfter(value);
  }

  let end = start + 1;
  let canSkipAnd = first === THOUSAND;

  while (end + 1 < tokens.length) {
    const next = wordAt(end + 1);
    if (next === THOUSAND && total === 0) {
      total = group * 1000;
      group = 0;
      room = 1000;
      canSkipAnd = true;
      end += 2;
      continue;
    }
    const hasAnd = next === 'e';
    const value = valueOf(hasAnd ? wordAt(end + 3) : next);
    if (value === undefined || value >= room || (!hasAnd && !canSkipAnd)) break;
    group += value;
    room = roomAfter(value);
    canSkipAnd = false;
    end += hasAnd ? 4 : 2;
  }

  return { value: total + group, end };
}

/** A lone "um/uma" is usually an article, so it is left for the item parser to interpret. */
const isLoneArticle = (tokens: string[], start: number, number: SpokenNumber) =>
  number.end === start + 1 && /^uma?$/.test(fold(tokens[start] ?? ''));

/** Rewrites numbers said in words as digits: "mil e duzentos reais" becomes "1200 reais". */
export function wordsToDigits(text: string): string {
  const tokens = text
    .replace(/\s+por\s+cento\b/gi, '%')
    .split(/(\s+|[^\p{L}\p{N}]+)/u)
    .filter((token) => token !== '');
  let output = '';
  let index = 0;
  while (index < tokens.length) {
    const number = readNumber(tokens, index);
    if (number && !isLoneArticle(tokens, index, number)) {
      output += String(number.value);
      index = number.end;
    } else {
      output += tokens[index];
      index += 1;
    }
  }
  return output;
}
