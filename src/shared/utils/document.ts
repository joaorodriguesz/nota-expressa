import { onlyDigits } from './phone';

/** Formats a CNPJ or CPF once it is complete and leaves anything else as typed. */
export function formatDocument(value: string): string {
  const digits = onlyDigits(value);
  if (digits.length === 14) {
    return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  if (digits.length === 11) return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  return value;
}
