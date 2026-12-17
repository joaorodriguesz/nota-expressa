import { DEFAULT_TEMPLATES } from '@/features/templates/domain/defaultTemplates';

import { CORPUS } from '../evaluation/corpus';
import { parseSpeech } from '../parser/parseSpeech';
import { hasDoubts, refineSpeech } from './refineSpeech';

const template = DEFAULT_TEMPLATES[0]!;
const loose =
  'o Anderson vai trazer o Corolla dele amanhã ele quer lavar o carro por fora e limpar os bancos aí fica cento e vinte a lavagem e duzentos e oitenta os bancos';
const answering = (answer: unknown) => ({
  timeoutMs: 1000,
  complete: jest.fn(async () => JSON.stringify(answer)),
});
const ask = (
  transcript: string,
  model: Parameters<typeof refineSpeech>[3] extends () => Promise<infer M> ? M : never,
) => refineSpeech(transcript, parseSpeech(transcript, template), template, async () => model);

describe('hasDoubts', () => {
  it.each([
    loose,
    'faz pro Anderson a lavagem detalhada aquela que custa uns cento e vinte',
    'lavagem detalhada e polimento para o cliente Beto a lavagem é 120 e o polimento 450',
  ])('asks for help with "%s"', (speech) => {
    expect(hasDoubts(parseSpeech(speech, template), template)).toBe(true);
  });

  it('stays out of the way when the rules understood everything', () => {
    const clear = CORPUS.filter(
      ({ templateId, expected }) =>
        templateId === template.id &&
        expected.client &&
        expected.items.every(([, , price]) => price),
    );
    const asked = clear.filter(({ speech }) => hasDoubts(parseSpeech(speech, template), template));
    expect(clear.length).toBeGreaterThan(10);
    expect(asked).toEqual([]);
  });
});

describe('refineSpeech', () => {
  it('turns loose speech into services, marked for the user to check', async () => {
    const result = await ask(
      loose,
      answering({
        client: 'Anderson',
        items: [
          { service: 'Lavagem detalhada', quantity: 1, reais: 120 },
          { service: 'Higienização interna', quantity: 1, reais: 280 },
        ],
      }),
    );
    expect(result.clientName).toBe('Anderson');
    expect(result.fields.vehicle).toBe('Corolla');
    expect(result.items).toMatchObject([
      { name: 'Lavagem detalhada', unitPrice: 12000, issue: 'ai-suggestion' },
      { name: 'Higienização interna', unitPrice: 28000, issue: 'ai-suggestion' },
    ]);
  });

  it('fills fields the rules missed, but only with words that were said', async () => {
    const speech = `${loose} ele vai pagar metade agora e o resto no cartão`;
    const answer = {
      client: 'Anderson',
      fields: {
        payment: 'metade agora e o resto no cartão',
        notes: 'Cliente antigo',
        vehicle: 'Gol',
      },
      items: [],
    };
    const { fields } = await ask(speech, answering(answer));
    expect(fields).toEqual({ vehicle: 'Corolla', payment: 'Metade agora e o resto no cartão' });
  });

  it.each([
    ['a price', { service: 'Lavagem detalhada', quantity: 1, reais: 150 }],
    ['a quantity', { service: 'Lavagem detalhada', quantity: 7, reais: 120 }],
    ['a service', { service: 'Troca de pneus', quantity: 1, reais: 120 }],
  ])('rejects %s that was never said', async (_, item) => {
    const before = parseSpeech(loose, template);
    const result = await ask(loose, answering({ client: 'Roberto', items: [item] }));
    expect(result).toEqual(before);
  });

  it('rejects an answer that loses a price', async () => {
    const speech = 'lavagem detalhada 120 reais e aquela que ele quer custa 450 reais';
    const answer = {
      client: '',
      items: [{ service: 'Lavagem detalhada', quantity: 1, reais: 120 }],
    };
    expect((await ask(speech, answering(answer))).items).toEqual(
      parseSpeech(speech, template).items,
    );
  });

  it('does not call the model when there is nothing to solve', async () => {
    const model = answering({});
    await ask('orçamento para Ana lavagem detalhada 120 reais', model);
    expect(model.complete).not.toHaveBeenCalled();
  });

  it.each([
    ['broken JSON', async () => '{"client":'],
    ['failure', async () => Promise.reject(new Error('out of memory'))],
    ['slowness', () => new Promise<string>(() => undefined)],
  ])('keeps the original result on %s', async (_, complete) => {
    expect(await ask(loose, { timeoutMs: 20, complete })).toEqual(parseSpeech(loose, template));
  });
});
