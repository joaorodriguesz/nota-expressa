import { soundsLike } from '@/shared/utils/similarity';
import { fold } from '@/shared/utils/text';

import { findPrices } from '../parser/price';

interface Alternative {
  transcript: string;
  confidence: number;
}

const VOCABULARY_WEIGHT = 1;
const PRICE_WEIGHT = 0.5;
/** The recognizer sorts by its own confidence, so leaving its first choice needs a good reason. */
const RANK_PENALTY = 0.4;

/**
 * Recognizers return several guesses for the same audio. They do not know this
 * is a quote, but the app does: the guess with more known services and prices wins.
 */
export function pickBestTranscript(alternatives: Alternative[], vocabulary: string[]): string {
  const terms = [...new Set(vocabulary.flatMap((term) => term.split(/\s+/)))].filter(
    (term) => term.length > 3,
  );
  const score = ({ transcript }: Alternative, rank: number) => {
    const words = transcript.split(/\s+/);
    const exact = new Set(words.map(fold));
    const known = terms.reduce((total, term) => {
      if (exact.has(fold(term))) return total + 1;
      return words.some((word) => soundsLike(word, term)) ? total + 0.5 : total;
    }, 0);
    const prices = findPrices(fold(transcript)).length;
    return known * VOCABULARY_WEIGHT + prices * PRICE_WEIGHT - rank * RANK_PENALTY;
  };

  let best = { transcript: '', score: -Infinity };
  alternatives.forEach((alternative, rank) => {
    const value = score(alternative, rank);
    if (alternative.transcript && value > best.score) {
      best = { transcript: alternative.transcript, score: value };
    }
  });
  return best.transcript;
}
