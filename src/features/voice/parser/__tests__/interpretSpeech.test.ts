import { DEFAULT_TEMPLATES } from '@/features/templates/domain/defaultTemplates';

import { CORPUS } from '../../evaluation/corpus';
import { interpretSpeech } from '../interpretSpeech';

const template = DEFAULT_TEMPLATES[0]!;
const interpret = (speech: string) => interpretSpeech(speech, template);
const rows = (speech: string) =>
  interpret(speech).speech.items.map((item) => [item.name, item.quantity, item.unitPrice]);

const COMPLETE = {
  clientName: 'João da Silva',
  clientPhone: '48999123456',
  fields: {
    vehicle: 'Honda Civic',
    year: '2022',
    plate: 'ABC-1D23',
    payment: 'Pix',
    deadline: '3 dias',
    notes: 'Cliente vai deixar o carro na sexta',
  },
};
const SERVICES = [
  ['Lavagem detalhada', 1, 12000],
  ['Polimento comercial', 1, 45000],
  ['Higienização interna', 1, 28000],
];

describe('step by step', () => {
  it.each([
    [
      'saying "próximo"',
      'João da Silva próximo 48 99912-3456 próximo Honda Civic 2022 próximo ABC1D23 próximo serviço 1 lavagem detalhada 120 reais serviço 2 polimento comercial 450 reais serviço 3 higienização interna 280 reais próximo Pix próximo 3 dias próximo cliente vai deixar o carro na sexta',
    ],
    [
      'saying the name of each step',
      'cliente João da Silva telefone 48 99912-3456 veículo Honda Civic 2022 placa ABC1D23 serviços prestados serviço um lavagem detalhada 120 reais serviço dois polimento comercial 450 reais serviço três higienização interna 280 reais pagamento Pix prazo 3 dias observação cliente vai deixar o carro na sexta',
    ],
    [
      'with punctuation and both commands',
      'Cliente. João da Silva. Próximo, telefone. 48, 99912, 3456. Próximo, veículo. Honda Civic, 2022. Próximo, placa. A B C 1 D 2 3. Próximo. Serviços prestados. Serviço 1, lavagem detalhada, R$ 120. Serviço 2, polimento comercial, R$ 450. Serviço 3, higienização interna, 280 reais. Próximo, pagamento. Pix. Próximo, prazo, 3 dias. Próximo. Observação: cliente vai deixar o carro na sexta.',
    ],
    [
      'with no capital letters',
      'joão da silva próximo 48 99912 3456 próximo honda civic 2022 próximo abc1d23 próximo lavagem detalhada 120 reais próximo serviço polimento comercial 450 reais outro serviço higienização interna 280 reais pagamento pix prazo três dias observações cliente vai deixar o carro na sexta',
    ],
    [
      'out of order',
      'placa ABC1D23 cliente João da Silva veículo Honda Civic 2022 serviço 1 lavagem detalhada 120 reais serviço 2 polimento comercial 450 reais serviço 3 higienização interna 280 reais prazo 3 dias telefone 48 99912-3456 pagamento Pix. Observação cliente vai deixar o carro na sexta',
    ],
  ])('fills the whole quote %s', (_, speech) => {
    expect(interpret(speech).speech).toMatchObject(COMPLETE);
    expect(rows(speech)).toEqual(SERVICES);
  });

  it.each([
    ['', 'client'],
    ['João da Silva', 'phone'],
    ['João da Silva próximo', 'phone'],
    ['João da Silva próximo 48 99912-3456', 'phone'],
    ['João da Silva próximo 48 99912-3456 próximo', 'vehicle'],
    ['cliente João telefone', 'phone'],
    ['cliente João telefone 48 99912-3456 veículo Civic placa', 'plate'],
    ['cliente João serviço 1', 'services'],
    ['cliente João serviço 1 lavagem detalhada 120 reais próximo', 'payment'],
    ['cliente João próximo próximo voltar', 'phone'],
  ])('knows what comes next after "%s"', (speech, stepId) => {
    expect(interpret(speech).currentStepId).toBe(stepId);
  });

  it('takes the answer as it is, even when the app does not know it', () => {
    const { speech } = interpret(
      'cliente Wanderleia Aparecida dos Santos Souza próximo 48 99912-3456 próximo Lamborghini Urus amarela próximo BRA2E19 próximo serviço 1 cristalização de vidros 200 reais serviço 2 motor',
    );
    expect(speech.clientName).toBe('Wanderleia Aparecida dos Santos Souza');
    expect(speech.fields.vehicle).toBe('Lamborghini Urus amarela');
    expect(speech.items).toMatchObject([
      { name: 'Cristalização de vidros', unitPrice: 20000 },
      { name: 'Motor', unitPrice: 0, issue: 'missing-price' },
    ]);
  });

  it('lets the user correct a step by saying its name again', () => {
    const { speech } = interpret('cliente João próximo 48 99912-3456 cliente João Pedro');
    expect(speech.clientName).toBe('João Pedro');
    expect(speech.clientPhone).toBe('48999123456');
  });

  it('understands a discount said between steps', () => {
    const { speech } = interpret(
      'cliente Ana serviço 1 lavagem detalhada 120 reais desconto 10% pagamento dinheiro',
    );
    expect(speech.discount).toEqual({ kind: 'percent', percent: 10 });
    expect(speech.fields.payment).toBe('Dinheiro');
  });

  it('never puts an unfinished step among the services', () => {
    const complete =
      'cliente João da Silva telefone 48 99912-3456 veículo Honda Civic placa ABC1D23 pagamento pix prazo 3 dias';
    const words = complete.split(' ');
    words.forEach((_, index) => {
      const partial = words.slice(0, index + 1).join(' ');
      expect([partial, rows(partial)]).toEqual([partial, []]);
    });
  });
});

describe('everything at once', () => {
  it('reads free speech as well as before', () => {
    const wrong = CORPUS.filter(({ templateId }) => templateId === template.id).filter(
      ({ speech, expected }) => {
        const result = interpret(speech).speech;
        return (
          JSON.stringify(rows(speech)) !== JSON.stringify(expected.items) ||
          (result.clientName ?? undefined) !== expected.client ||
          (result.clientPhone ?? undefined) !== expected.phone
        );
      },
    );
    expect(wrong.map(({ speech }) => [speech, interpret(speech).speech])).toEqual([]);
  });
});
