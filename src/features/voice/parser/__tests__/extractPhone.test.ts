import { DEFAULT_TEMPLATES } from '@/features/templates/domain/defaultTemplates';

import { parseSpeech } from '../parseSpeech';

const template = DEFAULT_TEMPLATES[0]!;

/** The many ways people say a number and recognizers write it. Nothing may leak into the services. */
describe('phone in speech', () => {
  it.each([
    ['telefone 48 99999-9999', '48999999999'],
    ['Telefone: (48) 99999-9999.', '48999999999'],
    ['telefone 48 9 9999 9999', '48999999999'],
    ['telefone 48999999999', '48999999999'],
    ['telefone 48, 99912, 3456', '48999123456'],
    ['telefone quarenta e oito, nove nove nove um dois, três quatro cinco seis', '48999123456'],
    ['telefone 4 8 9 9 9 1 2 3 4 5 6', '48999123456'],
    ['telefone zero quarenta e oito nove oito oito zero zero um dois três quatro', '48988001234'],
    ['o telefone dele é 48 98812-3040', '48988123040'],
    ['o número do telefone é 48 98812-3040', '48988123040'],
    ['telefone para contato 48 98812-3040', '48988123040'],
    ['telefone do cliente é o 48 98812-3040', '48988123040'],
    ['telefone DDD 48 número 98812-3040', '48988123040'],
    ['o zap dela é o 48 98812 meia meia 40', '48988126640'],
    ['contato 48 98812-3040', '48988123040'],
    ['telefone 3 0 2 2 1 5 1 5', '30221515'],
  ])('%s', (said, phone) => {
    for (const speech of [
      `orçamento para João da Silva ${said} lavagem detalhada 120 reais`,
      `orçamento para João da Silva. ${said}, 2 polimentos a 120 reais cada`,
      `orçamento para João da Silva lavagem detalhada 120 reais ${said}`,
    ]) {
      const result = parseSpeech(speech, template);
      expect([speech, result.clientPhone]).toEqual([speech, phone]);
      expect([speech, result.items.length, result.items[0]?.unitPrice]).toEqual([speech, 1, 12000]);
      expect(result.clientName).toBe('João da Silva');
    }
  });

  it.each([
    ['telefone 48 999', '48999'],
    ['telefone 48 99', '4899'],
    ['telefone', null],
    ['o telefone dele é', null],
  ])('never turns an unfinished phone into a service: "%s"', (said, phone) => {
    const result = parseSpeech(`orçamento para João lavagem detalhada 120 reais ${said}`, template);
    expect(result.clientPhone).toBe(phone);
    expect(result.items.map((item) => item.name)).toEqual(['Lavagem detalhada']);
  });

  it('still understands a phone as the thing being repaired', () => {
    const result = parseSpeech('conserto de telefone 200 reais', template);
    expect(result.clientPhone).toBeNull();
    expect(result.items).toMatchObject([{ name: 'Conserto de telefone', unitPrice: 20000 }]);
  });
});
