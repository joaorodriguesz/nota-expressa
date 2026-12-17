import { wordsToDigits } from '../numbers';

describe('wordsToDigits', () => {
  it.each([
    ['mil e duzentos reais', '1200 reais'],
    ['dois mil quinhentos e trinta e cinco', '2535'],
    ['cento e vinte e três', '123'],
    ['cem mil', '100000'],
    ['2 mil e 500', '2500'],
    ['3 mil', '3000'],
    ['vinte e um dias', '21 dias'],
    ['uma pintura e um reparo', 'uma pintura e um reparo'],
    ['nove oito sete', '9 8 7'],
    ['vinte reais e três tomadas', '20 reais e 3 tomadas'],
  ])('%s', (input, expected) => {
    expect(wordsToDigits(input)).toBe(expected);
  });
});
