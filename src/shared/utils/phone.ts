const COUNTRY_CODE = '55';

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Drops the country code and the carrier zero, leaving area code + number. */
export function normalizePhone(value: string): string {
  const digits = onlyDigits(value).replace(/^0+/, '');
  return digits.length > 11 && digits.startsWith(COUNTRY_CODE) ? digits.slice(2) : digits;
}

export function formatPhone(value: string): string {
  const digits = normalizePhone(value);
  if (digits.length === 11)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  if (digits.length === 9) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  if (digits.length === 8) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return value;
}

/**
 * Number in the format WhatsApp links expect, or null when it cannot be dialed.
 * A number said without area code borrows the one from the user's own phone.
 */
export function toWhatsAppNumber(value: string, ownPhone = ''): string | null {
  const digits = normalizePhone(value);
  if (digits.length === 10 || digits.length === 11) return COUNTRY_CODE + digits;
  const own = normalizePhone(ownPhone);
  if ((digits.length === 8 || digits.length === 9) && own.length >= 10) {
    return COUNTRY_CODE + own.slice(0, 2) + digits;
  }
  return null;
}
