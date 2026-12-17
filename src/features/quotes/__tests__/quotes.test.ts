import { DEFAULT_TEMPLATES } from '@/features/templates/domain/defaultTemplates';
import { parseSpeech } from '@/features/voice/parser/parseSpeech';

import { discountAmount, quoteTotal } from '../domain/calculations';
import { searchQuotes } from '../domain/history';
import { createDelivery, createQuote, itemFromService, mergeSpeech } from '../domain/quoteFactory';

const template = DEFAULT_TEMPLATES[0]!;
const quoteFrom = (transcript: string, existingCodes: string[] = []) =>
  createQuote({ template, speech: parseSpeech(transcript, template), transcript, existingCodes });

describe('createQuote', () => {
  const quote = quoteFrom('orçamento para João Silva lavagem detalhada 120 reais garantia 1 ano');

  it('identifies the quote by a short code taken from its UUID', () => {
    expect(quote.code).toMatch(/^[0-9A-F]{6}$/);
    expect(quote.id.toUpperCase().startsWith(quote.code)).toBe(true);
  });

  it('fills fields that were not spoken with the template default', () => {
    expect(quote.fields.find((field) => field.id === 'validity')?.value).toBe('7 dias');
  });

  it('adds a common field that was spoken but is not in the template', () => {
    expect(quote.fields.find((field) => field.id === 'warranty')).toMatchObject({
      label: 'Garantia',
      value: '1 ano',
    });
  });

  it('describes a known service', () => {
    expect(quote.items[0]?.details).toBe(
      'Pré-lavagem, limpeza externa, rodas, pneus e acabamento.',
    );
  });
});

describe('mergeSpeech', () => {
  it('adds items and only replaces what was said again', () => {
    const quote = quoteFrom('orçamento para João Silva lavagem detalhada 120 reais prazo 3 dias');
    const more = 'polimento comercial 450 reais prazo 5 dias';
    const merged = mergeSpeech(quote, parseSpeech(more, template), more);
    expect(merged.items.map((item) => item.name)).toEqual([
      'Lavagem detalhada',
      'Polimento comercial',
    ]);
    expect(merged.clientName).toBe('João Silva');
    expect(merged.fields.find((field) => field.id === 'deadline')?.value).toBe('5 dias');
  });
});

describe('totals', () => {
  const { items } = quoteFrom('lavagem detalhada 120 reais 3 bancos a 33,33 cada');

  it('adds items and applies the discount', () => {
    expect(quoteTotal({ items, discount: null })).toBe(21999);
    expect(quoteTotal({ items, discount: { kind: 'percent', percent: 10 } })).toBe(19799);
  });

  it('never lets the discount exceed the subtotal', () => {
    expect(discountAmount(items, { kind: 'amount', amount: 99999999 })).toBe(21999);
  });
});

describe('searchQuotes', () => {
  const sent = quoteFrom(
    'orçamento para Márcia telefone 48 99999-1234 lavagem detalhada 120 reais',
  );
  sent.deliveries = [createDelivery(sent, 'pdf', new Date())];
  const pending = quoteFrom('orçamento para Bruno polimento comercial 450 reais');
  const all = [sent, pending];

  it.each([
    ['marcia', sent],
    ['1234', sent],
    ['polimento', pending],
  ])('finds by "%s"', (query, expected) =>
    expect(searchQuotes(all, query, 'all')).toEqual([expected]),
  );

  it('finds by code', () => expect(searchQuotes(all, sent.code, 'all')).toContain(sent));

  it('filters by status', () => {
    expect(searchQuotes(all, '', 'sent')).toEqual([sent]);
    expect(searchQuotes(all, '', 'pending')).toEqual([pending]);
  });
});

it('asks for the price when a service picked from the list has none', () => {
  const service = { id: 's', name: 'Polimento', details: '', price: 0 };
  expect(itemFromService(service).issue).toBe('missing-price');
  expect(itemFromService({ ...service, price: 45000 })).not.toHaveProperty('issue');
});
