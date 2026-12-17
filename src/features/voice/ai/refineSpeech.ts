import { soundsLike } from '@/shared/utils/similarity';
import { fold } from '@/shared/utils/text';

import type { ParsedItem } from '../parser/extractItems';
import { wordsToDigits } from '../parser/numbers';
import type { ParsedSpeech } from '../parser/parseSpeech';
import type { TextModel } from './textModel';

/** Past this, waiting costs more than typing the missing piece. */
const TIMEOUT_MS = 8000;

interface Suggestion {
  client: string;
  prices: { service: string; reais: number }[];
}

const SCHEMA = {
  type: 'object',
  properties: {
    client: { type: 'string' },
    prices: {
      type: 'array',
      items: {
        type: 'object',
        properties: { service: { type: 'string' }, reais: { type: 'number' } },
        required: ['service', 'reais'],
      },
    },
  },
  required: ['client', 'prices'],
};

const isDoubtful = (item: ParsedItem) => item.issue === 'missing-price';

export const hasDoubts = (speech: ParsedSpeech): boolean =>
  !speech.clientName || speech.items.some(isDoubtful);

const buildPrompt = (transcript: string, speech: ParsedSpeech): string =>
  [
    'Fala de um prestador de serviço montando um orçamento:',
    `"${transcript}"`,
    'Responda só com o que foi dito. Se não foi dito, use "" no cliente e 0 no preço.',
    'client: nome do cliente.',
    `prices: preço em reais de cada um destes serviços: ${speech.items
      .filter(isDoubtful)
      .map((item) => item.name)
      .join('; ')}`,
  ].join('\n');

function parseSuggestion(json: string): Suggestion | null {
  try {
    const value = JSON.parse(json) as Partial<Suggestion>;
    return {
      client: typeof value.client === 'string' ? value.client.trim() : '',
      prices: Array.isArray(value.prices) ? value.prices : [],
    };
  } catch {
    return null;
  }
}

/** Small models make things up, so nothing is accepted unless the user really said it. */
function wasSaid(transcript: string) {
  const words = new Set(fold(wordsToDigits(transcript)).match(/[a-z]+|\d[\d.,]*\d|\d/g));
  const amounts = [...words].map((word) => Number(word.replace(/\./g, '').replace(',', '.')));
  return {
    name: (name: string) => name.split(/\s+/).every((word) => words.has(fold(word))),
    amount: (reais: number) => reais > 0 && amounts.includes(reais),
  };
}

function applySuggestion(
  speech: ParsedSpeech,
  suggestion: Suggestion,
  transcript: string,
): ParsedSpeech {
  const said = wasSaid(transcript);
  const { client, prices } = suggestion;
  return {
    ...speech,
    clientName: speech.clientName ?? (client && said.name(client) ? client : null),
    items: speech.items.map((item) => {
      if (!isDoubtful(item)) return item;
      const match = prices.find(
        ({ service, reais }) =>
          typeof service === 'string' && soundsLike(service, item.name) && said.amount(reais),
      );
      // Still flagged: a price found by the model is a hint for the user to confirm.
      return match
        ? { ...item, unitPrice: Math.round(match.reais * 100), issue: 'ambiguous-price' as const }
        : item;
    }),
  };
}

/** Resolves to null when time runs out. */
async function withTimeout<T>(work: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([work, expired]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Asks the model only about what the rules could not resolve. Anything that goes
 * wrong returns the original result, so the model can help but never get in the way.
 * The time limit includes loading the model.
 */
export async function refineSpeech(
  transcript: string,
  speech: ParsedSpeech,
  getModel: () => Promise<TextModel | null>,
  timeoutMs = TIMEOUT_MS,
): Promise<ParsedSpeech> {
  if (!hasDoubts(speech)) return speech;
  const ask = async () =>
    (await getModel())?.complete(buildPrompt(transcript, speech), SCHEMA) ?? null;
  try {
    const answer = await withTimeout(ask(), timeoutMs);
    const suggestion = answer === null ? null : parseSuggestion(answer);
    return suggestion ? applySuggestion(speech, suggestion, transcript) : speech;
  } catch {
    return speech;
  }
}
