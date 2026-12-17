/** Money is always an integer amount of cents, so totals never suffer rounding drift. */
export type Cents = number;

export function formatMoney(cents: Cents): string {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(Math.round(cents));
  const whole = String(Math.floor(absolute / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}R$ ${whole},${String(absolute % 100).padStart(2, '0')}`;
}

/** Text for an editable field: "1200,50", or empty when there is no amount yet. */
export function centsToInput(cents: Cents): string {
  if (!cents) return '';
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace('.', ',');
}

/** Reads what a person types in Brazil: "1.200,50", "1200", "35,5" or "35.50". */
export function parseDecimal(input: string): number {
  const cleaned = input.replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;
  const isThousands = /^\d{1,3}(\.\d{3})+$/.test(cleaned);
  const normalized =
    cleaned.includes(',') || isThousands ? cleaned.replace(/\./g, '').replace(',', '.') : cleaned;
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? value : 0;
}

export function parseMoney(input: string): Cents {
  return Math.round(parseDecimal(input) * 100);
}
