import { readEraseRequest, withoutRefusedErase } from '../eraseCommand';

describe('readEraseRequest', () => {
  it.each([
    ['apagar orçamento', 'waiting'],
    ['lavagem 100 reais, apagar o orçamento', 'waiting'],
    ['apagar o orçamento sim', 'yes'],
    ['excluir esse orçamento. Pode apagar', 'yes'],
    ['apagar o orçamento não', 'no'],
  ])('reads "%s"', (speech, answer) => {
    expect(readEraseRequest(speech)?.answer).toBe(answer);
  });

  it.each(['apagar serviço 1', 'apagar orçamento serviço 1 pintura', 'tirar riscos'])(
    'does not ask about "%s"',
    (speech) => {
      expect(readEraseRequest(speech)).toBeNull();
    },
  );
});

it('forgets a refused request', () => {
  expect(withoutRefusedErase('serviço 1 lavagem apagar o orçamento, não serviço 2 polimento')).toBe(
    'serviço 1 lavagem  serviço 2 polimento',
  );
});
