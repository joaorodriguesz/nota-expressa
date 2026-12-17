import { DEFAULT_TEMPLATES } from '@/features/templates/domain/defaultTemplates';
import { interpretSpeech } from '@/features/voice/parser/interpretSpeech';
import { parseSpeech } from '@/features/voice/parser/parseSpeech';

import { discountAmount, quoteTotal } from '../domain/calculations';
import { searchQuotes } from '../domain/history';
import {
  createDelivery,
  createQuote,
  itemFromService,
  applySpeech,
  speechFromQuote,
} from '../domain/quoteFactory';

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

describe('changing a quote by voice', () => {
  const quote = quoteFrom(
    'orçamento para João Silva lavagem detalhada 120 reais polimento comercial 450 reais prazo 3 dias desconto 10%',
  );
  const change = (speech: string) =>
    applySpeech(quote, interpretSpeech(speech, template, speechFromQuote(quote)).speech, speech);

  it('adds services and only replaces what was said again', () => {
    const changed = change('serviço 3 higienização interna 280 reais prazo 5 dias');
    expect(changed.items.map((item) => item.name)).toEqual([
      'Lavagem detalhada',
      'Polimento comercial',
      'Higienização interna',
    ]);
    expect(changed.clientName).toBe('João Silva');
    expect(changed.discount).toEqual(quote.discount);
    expect(changed.fields.find((field) => field.id === 'deadline')?.value).toBe('5 dias');
  });

  it('corrects a price without losing the item', () => {
    const changed = change('serviço 2 o valor é 500 reais');
    expect(changed.items[1]).toEqual({ ...quote.items[1], unitPrice: 50000 });
    expect(changed.items[0]).toEqual(quote.items[0]);
  });

  it('understands a correction without any command', () => {
    expect(change('lavagem detalhada 150 reais').items).toEqual([
      { ...quote.items[0], unitPrice: 15000 },
      quote.items[1],
    ]);
  });

  it('keeps the client when the speech starts with loose words', () => {
    const changed = change('então serviço 1 valor 200 reais');
    expect(changed.clientName).toBe('João Silva');
    expect(changed.items).toHaveLength(2);
    expect(changed.items[0]?.unitPrice).toBe(20000);
  });

  it('erases a service, a field and the discount', () => {
    const changed = change('apagar serviço 1 apagar desconto apagar prazo');
    expect(changed.items.map((item) => item.name)).toEqual(['Polimento comercial']);
    expect(changed.discount).toBeNull();
    expect(changed.fields.find((field) => field.id === 'deadline')?.value).toBe('');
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
