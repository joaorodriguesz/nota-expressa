import { readFinishCommand } from '../finishCommand';

describe('readFinishCommand', () => {
  const speech = 'lavagem detalhada 120 reais';

  it.each([
    'finalizar',
    'Finalizar.',
    'finalizar orçamento',
    'pode finalizar',
    'pode gerar o orçamento',
    'é só isso',
    'só isso, pode finalizar',
    'terminei',
    'pronto',
    'finalizar o orçamento por favor',
    'orçamento completo',
    'orçamento pronto',
    'fechar orçamento',
    'tá pronto',
    'acabou',
    'é só isso mesmo',
  ])('finishes on "%s"', (command) => {
    expect(readFinishCommand(`${speech} ${command}`)).toEqual({ text: speech, isFinished: true });
  });

  it.each([
    'finalizar a pintura da porta 100 reais',
    'acabamento final 80 reais',
    'serviço pronto em 2 dias',
    'pagamento no final',
    'polimento completo',
    'o carro fica pronto',
  ])('keeps listening on "%s"', (text) => {
    expect(readFinishCommand(text)).toEqual({ text, isFinished: false });
  });
});
