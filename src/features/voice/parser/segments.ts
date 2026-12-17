import { escapeRegExp, fold } from '@/shared/utils/text';

import { SERVICES_STEP, type Step } from './steps';

/** A stretch of speech and the step the user was on while saying it. */
export interface Segment {
  stepId: string;
  text: string;
}

export interface Segmentation {
  segments: Segment[];
  /** Step waiting for an answer at the end of the speech. */
  currentStepId: string;
  /** True when the user is following the steps instead of telling everything at once. */
  isGuided: boolean;
}

type Command = { type: 'next' | 'back' | 'service' } | { type: 'jump'; stepId: string };

interface Match {
  start: number;
  end: number;
  command: Command;
  /** "Próximo" and "serviço 1" only make sense in step-by-step speech. */
  provesGuided: boolean;
}

const ORDINALS =
  'primeir[oa]|segund[oa]|terceir[oa]|quart[oa]|quint[oa]|sext[oa]|ultim[oa]|outr[oa]|nov[oa]|mais um|proxim[oa]';
const EDGE_BEFORE = '(?<![\\p{L}\\d])';
const EDGE_AFTER = '(?![\\p{L}\\d])';
const NOT_A_PRICE = '(?!\\s*(?:\\d|,\\d|reais|real))';

const SERVICE_NUMBERED = new RegExp(
  `${EDGE_BEFORE}(?:servicos? (?:numero )?(?:\\d{1,2}|um)${EDGE_AFTER}${NOT_A_PRICE}|(?:${ORDINALS}) servico${EDGE_AFTER})`,
  'gu',
);
/** "Serviços" opens the step, but "serviço de pintura" is already a service. */
const SERVICES_LABEL = new RegExp(
  `${EDGE_BEFORE}(?:os )?servicos?(?: prestados?| realizados?| feitos?| e precos?)?${EDGE_AFTER}(?! (?:d[eoa]|geral|adicionais))`,
  'gu',
);
const NEXT = new RegExp(
  `${EDGE_BEFORE}(?:proxim[oa]|seguinte|avanca[r]?|pula[r]?|pode passar)(?: etapa| passo| campo)?${EDGE_AFTER}(?! servico)`,
  'gu',
);
const BACK = new RegExp(`${EDGE_BEFORE}(?:volta[r]?|etapa anterior|anterior)${EDGE_AFTER}`, 'gu');
/** After these words a step name is part of a sentence: "conserto do telefone". */
const INSIDE_SENTENCE =
  /(?:^|[^\p{L}])(?:d[eoa]s?|com|para|pra|pro|um|uma|no|na|seu|meu|esse|este) $/u;
/** Steps answered with a whole sentence, where the name of another step may just be a word. */
const NOTES = new Set(['notes', 'maintenance']);
const PAUSE_AFTER = /^\s*(?:[.,;:]|$)/;
const PAUSE_BEFORE = /(?:^|[.,;:¦]\s*|proxim[oa]\s*)$/;

function findAll(
  folded: string,
  pattern: RegExp,
  command: Command,
  provesGuided: boolean,
): Match[] {
  return [...folded.matchAll(pattern)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    command,
    provesGuided,
  }));
}

function findJumps(folded: string, step: Step): Match[] {
  const names = [step.label, ...step.names]
    .map((name) => escapeRegExp(fold(name)))
    .sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `${EDGE_BEFORE}(?:(?:o|a) )?(?:${names.join('|')})${EDGE_AFTER}`,
    'gu',
  );
  return findAll(folded, pattern, { type: 'jump', stepId: step.id }, false).filter(
    ({ start }) => !INSIDE_SENTENCE.test(folded.slice(0, start)),
  );
}

/** Leaves one command per position, preferring the longest. */
function withoutOverlaps(matches: Match[]): Match[] {
  const sorted = [...matches].sort((a, b) => a.start - b.start || b.end - a.end);
  const kept: Match[] = [];
  for (const match of sorted) {
    if (match.start >= (kept[kept.length - 1]?.end ?? 0)) kept.push(match);
  }
  return kept;
}

/**
 * "Observação: cliente vai deixar o carro" names the client without leaving the
 * note. People and cars show up in notes all the time, so they need a clear pause.
 */
function isCommandInsideNote(stepId: string, before: string, after: string): boolean {
  if (!PAUSE_BEFORE.test(before)) return false;
  return (stepId !== 'client' && stepId !== 'vehicle') || PAUSE_AFTER.test(after);
}

/**
 * Walks through the speech following the commands: "próximo" goes to the next
 * step, the name of a step jumps to it and "serviço 2" starts another service.
 *
 * @param asked Steps in order. "Próximo" walks through these.
 * @param known Every step that can be called by name.
 */
export function segmentSpeech(text: string, asked: Step[], known: Step[]): Segmentation {
  const folded = fold(text);
  const matches = withoutOverlaps([
    ...findAll(folded, SERVICE_NUMBERED, { type: 'service' }, true),
    ...findAll(folded, NEXT, { type: 'next' }, true),
    ...findAll(folded, BACK, { type: 'back' }, false),
    ...findAll(folded, SERVICES_LABEL, { type: 'service' }, false),
    ...known.flatMap((step) => findJumps(folded, step)),
  ]);
  const firstId = asked[0]?.id ?? SERVICES_STEP.id;
  const segments: Segment[] = [];
  let currentStepId = firstId;
  let cursor = 0;
  let isGuided = false;

  const moveBy = (delta: number) => {
    const index = asked.findIndex((step) => step.id === currentStepId);
    // From a step that is not asked, "próximo" resumes after the last one that was.
    const base = index >= 0 ? index : asked.findIndex((step) => step.id === SERVICES_STEP.id);
    return asked[Math.min(Math.max(base + delta, 0), asked.length - 1)]?.id ?? currentStepId;
  };

  for (const { start, end, command, provesGuided } of matches) {
    const before = folded.slice(0, start);
    if (
      command.type === 'jump' &&
      NOTES.has(currentStepId) &&
      !isCommandInsideNote(command.stepId, before, folded.slice(end))
    ) {
      continue;
    }

    segments.push({ stepId: currentStepId, text: text.slice(cursor, start) });
    cursor = end;
    isGuided ||= provesGuided || (command.type === 'jump' && before.trim() === '');
    if (command.type === 'service') currentStepId = SERVICES_STEP.id;
    else if (command.type === 'jump') currentStepId = command.stepId;
    else currentStepId = moveBy(command.type === 'next' ? 1 : -1);
  }
  segments.push({ stepId: currentStepId, text: text.slice(cursor) });

  return {
    segments: segments.filter((segment) => /[\p{L}\d]/u.test(segment.text)),
    currentStepId,
    isGuided,
  };
}
