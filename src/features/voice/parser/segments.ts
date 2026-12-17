import { escapeRegExp, fold } from '@/shared/utils/text';

import { withoutFillers } from './fillers';
import { SERVICES_STEP, type Step } from './steps';

/** Which service a command talks about: "serviço 2", "último serviço" or a new one. */
export type ServiceRef = number | 'last' | 'new';

/** What the user said or asked for, in order. */
export type Action =
  | { type: 'answer'; stepId: string; text: string; service: ServiceRef }
  | { type: 'clear'; stepId: string }
  | { type: 'removeService'; service: ServiceRef }
  | { type: 'reset' };

export interface Segmentation {
  actions: Action[];
  /** Step waiting for an answer at the end of the speech. */
  currentStepId: string;
  /** True when the user is following the steps instead of telling everything at once. */
  isGuided: boolean;
  /** True when at least one command was given. */
  isCommanded: boolean;
}

type Command =
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'reset' }
  | { type: 'undo' }
  | { type: 'service'; service: ServiceRef }
  | { type: 'removeService'; service: ServiceRef }
  | { type: 'jump'; stepId: string }
  | { type: 'clear'; stepId: string };

interface Match {
  start: number;
  end: number;
  command: Command;
  /** "Próximo" and "serviço 1" only make sense in step-by-step speech. */
  provesGuided: boolean;
}

const ORDINAL_NUMBERS: Record<string, number> = {
  primeiro: 1,
  segundo: 2,
  terceiro: 3,
  quarto: 4,
  quinto: 5,
  sexto: 6,
};
const EDGE_BEFORE = '(?<![\\p{L}\\d])';
const EDGE_AFTER = '(?![\\p{L}\\d])';
/** "Serviço 50 reais" is a price, but "serviço 2 500 reais" is the price of the second one. */
const NOT_A_PRICE = '(?!\\s*(?:reais|real)|[.,]\\d)';

/** "Corrigir o serviço 1", "faltou o valor do serviço 1", "voltar para o serviço 1". */
const EDIT_VERB =
  'corrigir|corrige|mudar|muda|alterar|altera|trocar|troca|voltar|volta|arrumar|arruma|falt(?:ou|a)|esqueci(?: de (?:falar|dizer|colocar))?|coloca[r]?|bota[r]?';
/** Narrower for steps: "trocar a placa" may well be a service. */
const EDIT_STEP_VERB =
  'corrigir|corrige|mudar|muda|alterar|altera|voltar|volta|falt(?:ou|a)|esqueci(?: de (?:falar|dizer|colocar))?';
const SERVICE_PREFIX = `(?:(?:${EDIT_VERB}|valor|preco|nome|d[eo]|o|a|no|ao|para|pra|pro|e) )*`;
const ERASE =
  '(?:apaga[r]?|remove[r]?|tira[r]?|exclui[r]?|deleta[r]?|cancela[r]?)(?: (?:o|a|os|as|esse|este|meu|todo))*';
const SERVICE_NAME = `(?:servicos? (?:numero )?(?<number>\\d{1,2}|um)${NOT_A_PRICE}|(?<ordinal>${Object.keys(ORDINAL_NUMBERS).join('|')}|ultimo) servico)`;

const SERVICE_NUMBERED = new RegExp(
  `${EDGE_BEFORE}${SERVICE_PREFIX}${SERVICE_NAME}${EDGE_AFTER}`,
  'gu',
);
const SERVICE_NEW = new RegExp(
  `${EDGE_BEFORE}(?:outro|novo|mais um|proximo) servico${EDGE_AFTER}`,
  'gu',
);
const SERVICE_ERASED = new RegExp(
  `${EDGE_BEFORE}${ERASE} (?:${SERVICE_NAME}|servico)${EDGE_AFTER}`,
  'gu',
);
const RESET = new RegExp(
  `${EDGE_BEFORE}(?:(?:${ERASE}|limpa[r]?)(?: (?:o|todo))* (?:orcamento|tudo|nota)|comeca[r]? (?:tudo )?(?:de novo|do zero)|recomeca[r]?)${EDGE_AFTER}`,
  'gu',
);
const UNDO = new RegExp(`${EDGE_BEFORE}(?:desfaz|desfazer)${EDGE_AFTER}`, 'gu');
/** "Serviços" opens the step, but "serviço de pintura" is already a service. */
const SERVICES_LABEL = new RegExp(
  `${EDGE_BEFORE}(?:os )?servicos?(?: prestados?| realizados?| feitos?| e precos?)?${EDGE_AFTER}(?! (?:d[eoa]|geral|adicionais))`,
  'gu',
);
const NEXT = new RegExp(
  `${EDGE_BEFORE}(?:proxim[oa]|seguinte|avanca[r]?|pula[r]?|pode passar)(?: etapa| passo| campo)?${EDGE_AFTER}(?! servico)`,
  'gu',
);
const BACK = new RegExp(
  `${EDGE_BEFORE}(?:volta[r]?(?: uma)?(?: etapa)?|etapa anterior|anterior)${EDGE_AFTER}`,
  'gu',
);
/** After these words a step name is part of a sentence: "conserto do telefone". */
const INSIDE_SENTENCE =
  /(?:^|[^\p{L}])(?:d[eoa]s?|com|para|pra|pro|um|uma|no|na|seu|meu|esse|este) $/u;
/** Steps answered with a whole sentence, where the name of another step may just be a word. */
const NOTES = new Set(['notes', 'maintenance']);
const PAUSE_AFTER = /^\s*(?:[.,;:]|$)/;
const PAUSE_BEFORE = /(?:^|[.,;:¦]\s*|proxim[oa]\s*)$/;

type Captured = Record<string, string | undefined>;

function findAll(
  folded: string,
  pattern: RegExp,
  toCommand: (groups: Captured) => Command,
  provesGuided: boolean,
): Match[] {
  return [...folded.matchAll(pattern)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    command: toCommand(match.groups ?? {}),
    provesGuided,
  }));
}

function toServiceRef({ number, ordinal }: Captured): ServiceRef {
  if (number) return number === 'um' ? 1 : Number(number);
  return (ordinal && ORDINAL_NUMBERS[ordinal]) || 'last';
}

const namesPattern = (step: Step) =>
  [step.label, ...step.names]
    .map((name) => escapeRegExp(fold(name)))
    .sort((a, b) => b.length - a.length)
    .join('|');

function findStepCommands(folded: string, step: Step): Match[] {
  const name = `(?:${namesPattern(step)})${EDGE_AFTER}`;
  const articles = '(?:(?:o|a|ao|para|pra|no|na|de|do|da) )*';
  const jumps = findAll(
    folded,
    new RegExp(`${EDGE_BEFORE}(?:(?:${EDIT_STEP_VERB}) ${articles}|(?:o|a) )?${name}`, 'gu'),
    () => ({ type: 'jump', stepId: step.id }),
    false,
  ).filter(({ start }) => !INSIDE_SENTENCE.test(folded.slice(0, start)));
  const clears = findAll(
    folded,
    new RegExp(`${EDGE_BEFORE}${ERASE} ${articles}${name}`, 'gu'),
    () => ({ type: 'clear', stepId: step.id }),
    true,
  );
  return [...clears, ...jumps];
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

/** "Serviço 1 limpar o carro" and "serviço 2 remover a placa" are names of services. */
function isServiceName(command: Command, spoken: string, matched: string): boolean {
  if (command.type !== 'jump' && command.type !== 'clear') return false;
  const startsService = spoken.trim() === '' && /^[\p{L}]+r /u.test(matched);
  return startsService || (/[aei]r $/.test(spoken) && /^[oa] /.test(matched));
}

/**
 * Walks through the speech following the commands: "próximo" goes to the next
 * step, the name of a step jumps to it, "serviço 2" opens that service and
 * "apagar" erases whatever comes after it.
 *
 * @param asked Steps in order. "Próximo" walks through these.
 * @param known Every step that can be called by name.
 * @param startId Step being answered before any command.
 */
export function segmentSpeech(
  text: string,
  asked: Step[],
  known: Step[],
  startId = asked[0]?.id ?? SERVICES_STEP.id,
): Segmentation {
  const folded = fold(text);
  const matches = withoutOverlaps([
    ...findAll(folded, RESET, () => ({ type: 'reset' }), true),
    ...findAll(folded, UNDO, () => ({ type: 'undo' }), true),
    ...findAll(
      folded,
      SERVICE_ERASED,
      (groups) => ({ type: 'removeService', service: toServiceRef(groups) }),
      true,
    ),
    ...findAll(
      folded,
      SERVICE_NUMBERED,
      (groups) => ({ type: 'service', service: toServiceRef(groups) }),
      true,
    ),
    ...findAll(folded, SERVICE_NEW, () => ({ type: 'service', service: 'new' }), true),
    ...findAll(folded, NEXT, () => ({ type: 'next' }), true),
    ...findAll(folded, BACK, () => ({ type: 'back' }), false),
    ...findAll(folded, SERVICES_LABEL, () => ({ type: 'service', service: 'new' }), false),
    ...known.flatMap((step) => findStepCommands(folded, step)),
  ]);
  const firstId = asked[0]?.id ?? SERVICES_STEP.id;
  const actions: Action[] = [];
  let currentStepId = startId;
  let service: ServiceRef = 'new';
  let isCommanded = false;
  let cursor = 0;
  let isGuided = false;

  const answer = (spoken: string) => {
    const answered = NOTES.has(currentStepId) ? spoken : withoutFillers(spoken);
    if (!/[\p{L}\d]/u.test(answered)) return;
    actions.push({ type: 'answer', stepId: currentStepId, text: answered, service });
  };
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

    const isNaming = currentStepId === SERVICES_STEP.id && service !== 'new';
    if (isNaming && isServiceName(command, folded.slice(cursor, start), folded.slice(start, end))) {
      continue;
    }

    answer(text.slice(cursor, start));
    cursor = end;
    isCommanded = true;
    isGuided ||= provesGuided || (command.type === 'jump' && before.trim() === '');
    service = 'new';

    switch (command.type) {
      case 'next':
        currentStepId = moveBy(1);
        break;
      case 'back':
        currentStepId = moveBy(-1);
        break;
      case 'jump':
        currentStepId = command.stepId;
        break;
      case 'service':
        currentStepId = SERVICES_STEP.id;
        service = command.service;
        break;
      case 'clear':
        actions.push(command);
        currentStepId = command.stepId;
        break;
      case 'removeService':
        actions.push(command);
        currentStepId = SERVICES_STEP.id;
        break;
      case 'reset':
        actions.push(command);
        currentStepId = firstId;
        break;
      case 'undo':
        actions.pop();
        break;
    }
  }
  answer(text.slice(cursor));

  return { actions, currentStepId, isGuided, isCommanded };
}
