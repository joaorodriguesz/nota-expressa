import type { Template } from '@/features/templates/domain/template';
import type { ParsedSpeech } from '@/features/voice/parser/parseSpeech';
import { createPersistentStore, useStore } from '@/shared/storage/persistentStore';

import type { DeliveryChannel, Quote } from './domain/quote';
import { createDelivery, createQuote, mergeSpeech } from './domain/quoteFactory';

export const quoteStore = createPersistentStore<Quote[]>({
  key: 'express-note/quotes',
  initial: [],
});

export const useQuotes = () => useStore(quoteStore);

export const useQuote = (id: string | undefined) => useQuotes().find((quote) => quote.id === id);

export async function addQuoteFromSpeech(
  template: Template,
  speech: ParsedSpeech,
  transcript: string,
): Promise<Quote> {
  const existingCodes = quoteStore.getSnapshot().map((quote) => quote.code);
  const quote = createQuote({ template, speech, transcript, existingCodes });
  await quoteStore.update((quotes) => [quote, ...quotes]);
  return quote;
}

export function updateQuote(id: string, change: (quote: Quote) => Quote): Promise<void> {
  return quoteStore.update((quotes) =>
    quotes.map((quote) =>
      quote.id === id ? { ...change(quote), updatedAt: new Date().toISOString() } : quote,
    ),
  );
}

export const completeQuoteFromSpeech = (id: string, speech: ParsedSpeech, transcript: string) =>
  updateQuote(id, (quote) => mergeSpeech(quote, speech, transcript));

export const recordDelivery = (id: string, channel: DeliveryChannel, sentAt: Date) =>
  updateQuote(id, (quote) => ({
    ...quote,
    deliveries: [...quote.deliveries, createDelivery(quote, channel, sentAt)],
  }));

export const deleteQuote = (id: string) =>
  quoteStore.update((quotes) => quotes.filter((quote) => quote.id !== id));
