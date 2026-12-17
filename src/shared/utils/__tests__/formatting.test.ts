import { formatMoment } from '../date';
import { centsToInput, formatMoney, parseMoney } from '../money';
import { formatPhone, normalizePhone, toWhatsAppNumber } from '../phone';

describe('money', () => {
  it.each([
    ['1.200,50', 120050],
    ['1200', 120000],
    ['1.200', 120000],
    ['35,5', 3550],
    ['35.50', 3550],
    ['R$ 80', 8000],
    ['', 0],
  ])('parses "%s"', (input, cents) => expect(parseMoney(input)).toBe(cents));

  it('formats with thousands separator', () => {
    expect(formatMoney(123456789)).toBe('R$ 1.234.567,89');
    expect(formatMoney(5)).toBe('R$ 0,05');
  });

  it('round-trips through the editable text', () => {
    [0, 5, 3550, 120000].forEach((cents) => expect(parseMoney(centsToInput(cents))).toBe(cents));
  });
});

describe('phone', () => {
  it('formats complete numbers', () => {
    expect(formatPhone('48999999999')).toBe('(48) 99999-9999');
    expect(formatPhone('4833334444')).toBe('(48) 3333-4444');
  });

  it('drops the country code', () =>
    expect(normalizePhone('+55 48 99999-9999')).toBe('48999999999'));

  it('borrows the area code from the owner', () => {
    expect(toWhatsAppNumber('99999-9999', '(48) 98888-7777')).toBe('5548999999999');
    expect(toWhatsAppNumber('99999-9999')).toBeNull();
    expect(toWhatsAppNumber('')).toBeNull();
  });
});

describe('formatMoment', () => {
  const now = new Date(2026, 11, 17, 18, 0);
  it.each([
    [new Date(2026, 11, 17, 9, 5), 'hoje às 09:05'],
    [new Date(2026, 11, 16, 23, 59), 'ontem às 23:59'],
    [new Date(2026, 11, 3, 14, 0), '03/12/2026 às 14:00'],
  ])('%s', (date, expected) => expect(formatMoment(date.toISOString(), now)).toBe(expected));
});
