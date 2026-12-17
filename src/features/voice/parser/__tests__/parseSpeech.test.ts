import { DEFAULT_TEMPLATES } from '@/features/templates/domain/defaultTemplates';
import { fieldFromLabel } from '@/features/templates/domain/fieldCatalog';
import type { Template } from '@/features/templates/domain/template';

import { OTHER_TRADES } from '../../evaluation/otherTrades';
import { parseSpeech } from '../parseSpeech';

const TEMPLATES = [...DEFAULT_TEMPLATES, ...OTHER_TRADES];

const template = (id: string): Template => {
  const found = TEMPLATES.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown template ${id}`);
  return found;
};

/** [quantity, unit, name, unit price in cents] */
const rows = (speech: string, id = 'construction') =>
  parseSpeech(speech, template(id)).items.map((item) => [
    item.quantity,
    item.unit,
    item.name,
    item.unitPrice,
  ]);

describe('parseSpeech', () => {
  it('reads a whole quote as a person would dictate it, with no punctuation', () => {
    const result = parseSpeech(
      'orçamento para Maria Souza telefone 11 98765 4321 três tomadas a 25 reais cada instalação do chuveiro 150 reais prazo dois dias garantia 90 dias pagamento no Pix',
      template('electrical-plumbing'),
    );
    expect(result.clientName).toBe('Maria Souza');
    expect(result.clientPhone).toBe('11987654321');
    expect(result.fields).toEqual({ deadline: '2 dias', warranty: '90 dias', payment: 'No Pix' });
    expect(result.items).toEqual([
      { details: '', name: 'Tomadas', quantity: 3, unit: '', unitPrice: 2500 },
      { details: '', name: 'Instalação do chuveiro', quantity: 1, unit: '', unitPrice: 15000 },
    ]);
  });

  it.each(TEMPLATES.map((item) => [item.name, item] as const))(
    'understands the example shown for "%s"',
    (_, item) => {
      const result = parseSpeech(item.example, item);
      expect(result.clientName).toMatch(/^\p{Lu}\p{L}+( d[ao])? \p{Lu}\p{L}+$/u);
      expect(result.items.length).toBeGreaterThanOrEqual(2);
      expect(result.items.every((row) => row.unitPrice > 0 && !row.issue)).toBe(true);
      expect(Object.keys(result.fields).length).toBeGreaterThanOrEqual(1);
      expect({ ...result }).toMatchSnapshot();
    },
  );

  describe('prices', () => {
    it.each([
      ['pintura da sala por 800 reais', [1, '', 'Pintura da sala', 80000]],
      ['pintura da sala oitocentos reais', [1, '', 'Pintura da sala', 80000]],
      ['20 metros de cabo a 5 reais o metro', [20, 'm', 'Cabo', 500]],
      ['pintura de 40 metros quadrados a 25 reais o metro', [40, 'm²', 'Pintura', 2500]],
      ['10 sacos de cimento a R$ 35,50 cada', [10, 'saco', 'Cimento', 3550]],
      ['duas diárias de duzentos reais', [2, 'diária', 'Diária', 20000]],
      ['4 portas por mil e duzentos reais', [4, '', 'Portas', 30000]],
      ['3 torneiras por 100 reais', [1, '', '3 torneiras', 10000]],
      ['reforma do banheiro R$ 1.200', [1, '', 'Reforma do banheiro', 120000]],
      ['reforma do banheiro 2 mil e 500 reais', [1, '', 'Reforma do banheiro', 250000]],
      ['troca do registro 80', [1, '', 'Troca do registro', 8000]],
      ['um chuveiro 35 reais e 50 centavos', [1, '', 'Chuveiro', 3550]],
      ['2 lâmpadas a trinta e cinco e cinquenta cada', [2, '', 'Lâmpadas', 3550]],
    ])('%s', (speech, expected) => {
      expect(rows(speech)).toEqual([expected]);
    });

    it('separates items joined by connectors', () => {
      expect(
        rows(
          'pintura da sala 800 reais e mais troca do piso 1500 reais também 2 portas a 300 reais cada',
        ),
      ).toEqual([
        [1, '', 'Pintura da sala', 80000],
        [1, '', 'Troca do piso', 150000],
        [2, '', 'Portas', 30000],
      ]);
    });

    it('flags prices that could be per unit or total', () => {
      expect(parseSpeech('3 tomadas 75 reais', template('construction')).items).toEqual([
        {
          details: '',
          name: 'Tomadas',
          quantity: 3,
          unit: '',
          unitPrice: 7500,
          issue: 'ambiguous-price',
        },
      ]);
    });

    it('keeps a service that was mentioned without a price', () => {
      expect(
        parseSpeech('pintura da sala 800 reais e troca da fechadura', template('construction'))
          .items[1],
      ).toEqual({
        details: '',
        name: 'Troca da fechadura',
        quantity: 1,
        unit: '',
        unitPrice: 0,
        issue: 'missing-price',
      });
    });
  });

  describe('client', () => {
    it.each([
      ['orçamento para o seu João 3 tomadas a 25 reais', 'Seu João'],
      ['nota para dona maria pintura da sala 800 reais', 'Dona Maria'],
      ['cliente José da Silva pintura 800 reais', 'José da Silva'],
      ['para o Carlos, troca de óleo 180 reais', 'Carlos'],
      ['pintura da sala 800 reais', null],
      ['instalação de tomadas para sala 100 reais', null],
    ])('%s', (speech, expected) => {
      expect(parseSpeech(speech, template('construction')).clientName).toBe(expected);
    });
  });

  describe('phone', () => {
    it.each([
      ['telefone nove oito sete seis cinco quatro três dois um', '987654321'],
      ['whatsapp dele é 11 9 8765-4321', '11987654321'],
      ['celular +55 11 98765-4321', '11987654321'],
      ['telefone 3 meia 4 1 2 2 3 3', '36412233'],
    ])('%s', (speech, expected) => {
      expect(parseSpeech(speech, template('construction')).clientPhone).toBe(expected);
    });

    it('does not mistake a price for a phone', () => {
      expect(parseSpeech('pintura 12000 reais', template('construction')).clientPhone).toBeNull();
    });
  });

  describe('discount', () => {
    it.each([
      ['pintura 800 reais com desconto de 10%', { kind: 'percent', percent: 10 }],
      ['pintura 800 reais desconto de dez por cento', { kind: 'percent', percent: 10 }],
      ['pintura 800 reais menos 50 reais de desconto', { kind: 'amount', amount: 5000 }],
    ])('%s', (speech, expected) => {
      const result = parseSpeech(speech, template('construction'));
      expect(result.discount).toEqual(expected);
      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.unitPrice).toBe(80000);
    });
  });

  describe('fields', () => {
    it('keeps the house number out of the items', () => {
      const result = parseSpeech(
        'endereço rua das flores 120 pintura da sala 800 reais',
        template('construction'),
      );
      expect(result.fields.address).toBe('Rua das flores 120');
      expect(result.items[0]?.name).toBe('Pintura da sala');
    });

    it('accepts the duration before the field name', () => {
      const result = parseSpeech(
        'troca de óleo 180 reais com 90 dias de garantia',
        template('auto-repair'),
      );
      expect(result.fields.warranty).toBe('90 dias');
      expect(result.items).toHaveLength(1);
    });

    it('recognizes a field created by the user', () => {
      const custom = { services: [], fields: [fieldFromLabel('x', 'Cor da tinta')] };
      const result = parseSpeech('pintura 800 reais cor da tinta branco gelo', custom);
      expect(result.fields.x).toBe('Branco gelo');
      expect(result.items).toHaveLength(1);
    });
  });

  it('returns nothing for empty speech', () => {
    expect(parseSpeech('', template('general'))).toEqual({
      clientName: null,
      clientPhone: null,
      discount: null,
      fields: {},
      extraFields: [],
      items: [],
      leftovers: [],
    });
  });
});
