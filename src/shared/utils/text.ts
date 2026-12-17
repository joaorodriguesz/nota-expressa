/** Lowercases and strips accents while keeping a 1:1 index mapping with the input. */
export function fold(text: string): string {
  return Array.from(text.normalize('NFC'), (char) => {
    const base = char.normalize('NFD').charAt(0).toLowerCase();
    return char.length === 1 ? base : char;
  }).join('');
}

export function capitalizeFirst(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

export function collapseSpaces(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
