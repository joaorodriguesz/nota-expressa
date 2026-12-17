import { normalizePhone } from '@/shared/utils/phone';
import { fold } from '@/shared/utils/text';

import { cutOut, type Extraction } from './boundary';

const LABELED =
  /\b(?:telefone|celular|whatsapp|whats|zap|numero|contato)(?: del[ea]| do cliente| da cliente)?(?: e)?[:\s]+((?:\+?\d|meia|um)(?:[\s().-]*(?:\d|meia\b|um\b))+)/;
const BARE = /(?:\+?55\s?)?\(?\b\d{2}\)?\s?9?\s?\d{4}[\s-]?\d{4}\b/;

/** In "98765 4321 3 tomadas" the last number is the quantity of the next item, not a digit. */
const NEXT_ITEM_QUANTITY = /(\d{4})\s+\d{1,3}$/;

const isPhone = (digits: string) => digits.length >= 8 && digits.length <= 11;

export function extractPhone(text: string): Extraction<string> {
  const folded = fold(text);
  const labeled = LABELED.exec(folded);
  const match = labeled ?? BARE.exec(folded);
  if (!match) return { value: null, rest: text };

  const captured = (labeled ? labeled[1] : match[0]) ?? '';
  const withoutQuantity = captured.replace(NEXT_ITEM_QUANTITY, '$1');
  const spoken = isPhone(normalizePhone(withoutQuantity)) ? withoutQuantity : captured;
  // "meia" is how Brazilians say 6 in phone numbers.
  const digits = normalizePhone(spoken.replace(/meia/g, '6').replace(/um/g, '1'));
  if (!isPhone(digits)) return { value: null, rest: text };
  return {
    value: digits,
    rest: cutOut(text, match.index, match.index + match[0].lastIndexOf(captured) + spoken.length),
  };
}
