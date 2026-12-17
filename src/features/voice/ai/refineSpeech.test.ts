import type { ParsedSpeech } from '../parser/parseSpeech';
import { refineSpeech } from './refineSpeech';

const transcript = 'faz pro Anderson a lavagem detalhada aquela que custa uns cento e vinte';
const speech: ParsedSpeech = {
  clientName: null,
  clientPhone: null,
  discount: null,
  fields: {},
  extraFields: [],
  items: [
    {
      name: 'Lavagem detalhada',
      details: '',
      quantity: 1,
      unit: '',
      unitPrice: 0,
      issue: 'missing-price',
    },
  ],
};
const answering = (answer: unknown) => ({ complete: jest.fn(async () => JSON.stringify(answer)) });

describe('refineSpeech', () => {
  it('fills in what the rules missed and keeps the price marked for review', async () => {
    const model = answering({
      client: 'Anderson',
      prices: [{ service: 'Lavagem detalhada', reais: 120 }],
    });
    const result = await refineSpeech(transcript, speech, async () => model);
    expect(result.clientName).toBe('Anderson');
    expect(result.items[0]).toMatchObject({ unitPrice: 12000, issue: 'ambiguous-price' });
  });

  it('rejects names and prices that were never said', async () => {
    const model = answering({
      client: 'Roberto',
      prices: [{ service: 'Lavagem detalhada', reais: 150 }],
    });
    expect(await refineSpeech(transcript, speech, async () => model)).toEqual(speech);
  });

  it('does not call the model when there is nothing to solve', async () => {
    const model = answering({});
    const clear = { ...speech, clientName: 'Ana', items: [] };
    expect(await refineSpeech(transcript, clear, async () => model)).toBe(clear);
    expect(model.complete).not.toHaveBeenCalled();
  });

  it.each([
    ['broken JSON', async () => '{"client":'],
    ['failure', async () => Promise.reject(new Error('out of memory'))],
    ['slowness', () => new Promise<string>(() => undefined)],
  ])('keeps the original result on %s', async (_, complete) => {
    expect(await refineSpeech(transcript, speech, async () => ({ complete }), 20)).toEqual(speech);
  });
});
