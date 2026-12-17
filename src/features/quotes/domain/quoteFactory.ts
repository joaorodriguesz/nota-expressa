import { fieldFromLabel } from '@/features/templates/domain/fieldCatalog';
import type { CatalogService, Template, TemplateField } from '@/features/templates/domain/template';
import type { ParsedSpeech } from '@/features/voice/parser/parseSpeech';
import { createId } from '@/shared/utils/id';

import { quoteTotal } from './calculations';
import type { Delivery, DeliveryChannel, Quote, QuoteField, QuoteItem } from './quote';

const toQuoteItems = (speech: ParsedSpeech): QuoteItem[] =>
  speech.items.map((item) => ({ ...item, id: item.id ?? createId() }));

const CODE_LENGTH = 6;

/** The code is the start of the UUID ("7F3A9C"), drawn again on the rare clash with another quote. */
function createIdentity(existingCodes: string[]): Pick<Quote, 'id' | 'code'> {
  let id = createId();
  while (existingCodes.includes(toCode(id))) id = createId();
  return { id, code: toCode(id) };
}

const toCode = (uuid: string): string => uuid.slice(0, CODE_LENGTH).toUpperCase();

const toQuoteField = (
  { id, label, section, defaultValue }: TemplateField,
  value = defaultValue,
): QuoteField => ({ id, label, section, value });

interface NewQuote {
  template: Template;
  speech: ParsedSpeech;
  transcript: string;
  existingCodes: string[];
  now?: Date;
}

export function createQuote({
  template,
  speech,
  transcript,
  existingCodes,
  now = new Date(),
}: NewQuote): Quote {
  const timestamp = now.toISOString();
  return {
    ...createIdentity(existingCodes),
    templateId: template.id,
    templateName: template.name,
    color: template.color,
    createdAt: timestamp,
    updatedAt: timestamp,
    clientName: speech.clientName ?? '',
    clientPhone: speech.clientPhone ?? '',
    items: toQuoteItems(speech),
    discount: speech.discount,
    fields: [
      ...template.fields.map((field) => toQuoteField(field, speech.fields[field.id])),
      ...speech.extraFields.map((field) => toQuoteField(field)),
    ],
    transcript,
    deliveries: [],
  };
}

/** What is already on the quote, as the starting point for changing it by voice. */
export const speechFromQuote = (quote: Quote): ParsedSpeech => ({
  clientName: quote.clientName || null,
  clientPhone: quote.clientPhone || null,
  discount: quote.discount,
  fields: Object.fromEntries(quote.fields.map(({ id, value }) => [id, value])),
  extraFields: [],
  items: quote.items,
  leftovers: [],
});

/** Saves the result of a speech that was interpreted on top of `speechFromQuote`. */
export function applySpeech(quote: Quote, speech: ParsedSpeech, transcript: string): Quote {
  const extras = new Map(speech.extraFields.map((field) => [field.id, toQuoteField(field)]));
  const fields = quote.fields.map((field) => {
    const value = extras.get(field.id)?.value ?? speech.fields[field.id] ?? field.value;
    extras.delete(field.id);
    return { ...field, value };
  });
  return {
    ...quote,
    clientName: speech.clientName ?? '',
    clientPhone: speech.clientPhone ?? '',
    discount: speech.discount,
    items: toQuoteItems(speech),
    fields: [...fields, ...extras.values()],
    transcript: [quote.transcript, transcript].filter(Boolean).join('\n'),
  };
}

export function createDelivery(quote: Quote, channel: DeliveryChannel, sentAt: Date): Delivery {
  return {
    id: createId(),
    sentAt: sentAt.toISOString(),
    channel,
    recipientName: quote.clientName,
    recipientPhone: quote.clientPhone,
    total: quoteTotal(quote),
  };
}

/** Rebuilds enough of a deleted template to keep completing its quotes by voice. */
export const templateFromQuote = (quote: Quote): Template => ({
  id: quote.templateId,
  name: quote.templateName,
  color: quote.color,
  fields: quote.fields.map((field) => ({
    ...fieldFromLabel(field.id, field.label),
    section: field.section,
  })),
  services: [],
  example: 'Mais um serviço, 100 reais. Prazo 5 dias.',
});

export const itemFromService = ({ name, details, price }: CatalogService): QuoteItem => ({
  id: createId(),
  name,
  details,
  quantity: 1,
  unit: '',
  unitPrice: price,
  ...(price === 0 && { issue: 'missing-price' as const }),
});
