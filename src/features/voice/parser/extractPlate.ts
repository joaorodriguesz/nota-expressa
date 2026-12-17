import { fold } from '@/shared/utils/text';

import { cutOut, type Extraction } from './boundary';

const LETTER_NAMES: Record<string, string> = {
  be: 'b',
  ce: 'c',
  de: 'd',
  efe: 'f',
  ge: 'g',
  aga: 'h',
  jota: 'j',
  ka: 'k',
  ca: 'k',
  ele: 'l',
  eme: 'm',
  ene: 'n',
  pe: 'p',
  que: 'q',
  erre: 'r',
  esse: 's',
  te: 't',
  ve: 'v',
  dabliu: 'w',
  xis: 'x',
  ipsilon: 'y',
  ze: 'z',
  um: '1',
  uma: '1',
  meia: '6',
};
/** Old plates are ABC-1234 and Mercosul plates are ABC1D23. */
const VALID_PLATE = /^[a-z]{3}\d[a-z\d]\d{2}$/;
const PLATE_LENGTH = 7;
const LABEL = /\bplaca(?: do carro| do veiculo| dele| dela)?(?: e)?[ :]+/;
/** Without the word "placa", only a block of capital letters is trustworthy. */
const BARE = /\b[A-Z]{3}[- ]?\d[A-Z\d]\d{2}\b/;

const format = (plate: string) => `${plate.slice(0, 3)}-${plate.slice(3)}`.toUpperCase();

/** Reads a plate that may be spelled out: "a bê cê 1 dê 23". */
function readSpelled(folded: string): { plate: string; length: number } | null {
  let plate = '';
  for (const token of folded.matchAll(/[a-z\d]+/g)) {
    plate += LETTER_NAMES[token[0]] ?? token[0];
    if (plate.length >= PLATE_LENGTH) {
      return VALID_PLATE.test(plate) ? { plate, length: token.index + token[0].length } : null;
    }
  }
  return null;
}

export function extractPlate(text: string): Extraction<string> {
  const folded = fold(text);
  const label = LABEL.exec(folded);
  if (label) {
    const start = label.index + label[0].length;
    const spelled = readSpelled(folded.slice(start));
    if (spelled) {
      return {
        value: format(spelled.plate),
        rest: cutOut(text, label.index, start + spelled.length),
      };
    }
  }
  const bare = BARE.exec(text);
  if (!bare) return { value: null, rest: text };
  return {
    value: format(bare[0].replace(/[- ]/g, '')),
    rest: cutOut(text, bare.index, bare.index + bare[0].length),
  };
}
