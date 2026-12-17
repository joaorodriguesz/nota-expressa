/**
 * Marks where a recognized piece was cut out of the speech, so the words before
 * and after it are never glued together into one item.
 */
export const BOUNDARY = '¦';

export interface Extraction<T> {
  value: T | null;
  rest: string;
}

export function cutOut(text: string, start: number, end: number): string {
  return `${text.slice(0, start)} ${BOUNDARY} ${text.slice(end)}`;
}
