import type { CatalogService } from '@/features/templates/domain/template';
import { soundsLike } from '@/shared/utils/similarity';
import { fold } from '@/shared/utils/text';

import { BOUNDARY } from './boundary';
import type { ParsedItem } from './extractItems';

const FILLERS = new Set(['de', 'da', 'do', 'das', 'dos', 'a', 'o', 'e', 'no', 'na', 'em', 'com']);
const JOINERS = new Set([BOUNDARY, 'e', 'mais', 'com', 'tambem']);

const contentWords = (text: string) =>
  text.split(/[^\p{L}\d]+/u).filter((word) => word && !FILLERS.has(fold(word)));

const includesWord = (words: string[], target: string) =>
  words.some((word) => soundsLike(word, target));
const isSubset = (part: string[], whole: string[]) =>
  part.every((word) => includesWord(whole, word));

export interface ServiceMatch {
  service: CatalogService;
  /** False when the user said something beyond the service name, which must be kept. */
  isWholeName: boolean;
}

/** Finds the service the user meant, tolerating misheard words and shortened names. */
export function matchService(spoken: string, services: CatalogService[]): ServiceMatch | null {
  const words = contentWords(spoken);
  if (words.length === 0) return null;
  const candidates = services.map((service) => ({ service, words: contentWords(service.name) }));

  const complete = candidates
    .filter((candidate) => isSubset(candidate.words, words))
    .sort((a, b) => b.words.length - a.words.length)[0];
  if (complete) {
    return { service: complete.service, isWholeName: isSubset(words, complete.words) };
  }

  // "vitrificação" alone is enough when only one service could be meant.
  const shortened = candidates.filter(
    (candidate) =>
      soundsLike(words[0] ?? '', candidate.words[0] ?? '') && isSubset(words, candidate.words),
  );
  const only = shortened.length === 1 ? shortened[0] : undefined;
  return only ? { service: only.service, isWholeName: true } : null;
}

/** Uses the catalog to fix the name, describe the service and fill in a missing price. */
export function applyCatalog(item: ParsedItem, services: CatalogService[]): ParsedItem {
  const match = matchService(item.name, services);
  if (!match) return item;
  const { service, isWholeName } = match;
  const { issue, ...rest } = item;
  const usesCatalogPrice = issue === 'missing-price' && service.price > 0;
  const remainingIssue = usesCatalogPrice ? undefined : issue;
  return {
    ...rest,
    name: isWholeName ? service.name : item.name,
    details: service.details,
    unitPrice: usesCatalogPrice ? service.price : item.unitPrice,
    ...(remainingIssue && { issue: remainingIssue }),
  };
}

/** Number of words taken by a full service name starting at `start`, or 0. */
function serviceLengthAt(words: string[], start: number, services: CatalogService[]): number {
  const lengths = services.map((service) => {
    const target = service.name.split(/\s+/);
    const matches = target.every((word, offset) => soundsLike(words[start + offset] ?? '', word));
    return matches ? target.length : 0;
  });
  return Math.max(0, ...lengths);
}

const isServiceHead = (word: string, services: CatalogService[]) =>
  services.some((service) => soundsLike(word, service.name.split(/\s+/)[0] ?? ''));

/**
 * Separates services listed back to back with no price in between, as in
 * "lavagem detalhada higienização interna e polimento".
 */
export function separateServices(text: string, services: CatalogService[]): string {
  const words = text.split(/\s+/).filter(Boolean);
  const output: string[] = [];
  let index = 0;
  let afterService: boolean = false;

  while (index < words.length) {
    const word = words[index] ?? '';
    const bare = word.replace(/[,.;]+$/, '');
    const previous = words[index - 1] ?? '';
    const previousFolded = fold(previous);
    const fullLength = serviceLengthAt(
      words.map((item) => item.replace(/[,.;]+$/, '')),
      index,
      services,
    );
    const canStartHere: boolean =
      afterService || JOINERS.has(previousFolded) || /[,.;]$/.test(previous);
    const startsService: boolean =
      fullLength > 0 || (canStartHere && isServiceHead(bare, services));
    const continuesPhrase = FILLERS.has(previousFolded) && !JOINERS.has(previousFolded);
    const followsQuantity = /^(\d+|uma?)$/.test(previousFolded);

    if (startsService && index > 0 && !continuesPhrase && !followsQuantity) output.push(BOUNDARY);
    const length = Math.max(fullLength, 1);
    output.push(...words.slice(index, index + length));
    afterService = startsService;
    index += length;
  }
  return output.join(' ');
}
