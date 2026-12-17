import { fold } from './text';

/** Collapses spellings that sound alike in Portuguese, which is how recognizers usually err. */
export function soundKey(word: string): string {
  return fold(word.replace(/ç/gi, 's'))
    .replace(/ph/g, 'f')
    .replace(/[^a-z0-9]/g, '')
    .replace(/ss|sc(?=[ei])|c(?=[ei])|z|x/g, 's')
    .replace(/ch/g, 's')
    .replace(/qu(?=[ei])|k/g, 'c')
    .replace(/g(?=[ei])/g, 'j')
    .replace(/w/g, 'v')
    .replace(/y/g, 'i')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1')
    .replace(/n(?=[pb])/g, 'm');
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current.push(
        Math.min(
          (previous[j] ?? 0) + 1,
          (current[j - 1] ?? 0) + 1,
          (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
        ),
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}

/** From 0 (nothing in common) to 1 (sounds the same). */
export function similarity(a: string, b: string): number {
  const [left, right] = [soundKey(a), soundKey(b)];
  const longest = Math.max(left.length, right.length);
  return longest === 0 ? 0 : 1 - editDistance(left, right) / longest;
}

const SHORT_WORD = 4;
const MIN_SIMILARITY = 0.74;

/** Short words must sound identical, otherwise "gol" would match "gal". */
export function soundsLike(a: string, b: string): boolean {
  const shortest = Math.min(soundKey(a).length, soundKey(b).length);
  return similarity(a, b) >= (shortest <= SHORT_WORD ? 1 : MIN_SIMILARITY);
}
