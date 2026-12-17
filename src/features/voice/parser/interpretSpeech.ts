import type { Discount } from '@/features/quotes/domain/quote';
import type { Template, TemplateField } from '@/features/templates/domain/template';
import { capitalizeFirst, collapseSpaces, fold } from '@/shared/utils/text';

import {
  addOrCorrect,
  applyServiceAnswer,
  removeNamed,
  removeService,
  splitNamedErase,
} from './correctService';
import { withoutRefusedErase } from './eraseCommand';
import { extractClient, formatPersonName } from './extractClient';
import { extractDiscount } from './extractDiscount';
import { extractFields } from './extractFields';
import { extractItems, type ParsedItem } from './extractItems';
import { extractPhone } from './extractPhone';
import { extractPlate } from './extractPlate';
import { extractVehicle, formatVehicleName, formatYear, YEAR } from './extractVehicle';
import { wordsToDigits } from './numbers';
import { fieldsMissingFrom, parseSpeech, type ParsedSpeech } from './parseSpeech';
import { hasPrice } from './price';
import { segmentSpeech, type Action } from './segments';
import { applyCatalog, separateServices } from './serviceMatcher';
import { SERVICE_START } from './serviceWords';
import { stepFromField, SERVICES_STEP, stepsFor, type Step } from './steps';

export interface Interpretation {
  speech: ParsedSpeech;
  /** What the app is waiting to hear now. */
  currentStepId: string;
  /** True when the user gave a command, and not just said something near the microphone. */
  isCommanded: boolean;
}

/** Changing a quote starts with no question, so loose words are not the client's name. */
const NO_STEP = 'none';

export const EMPTY_SPEECH: ParsedSpeech = {
  clientName: null,
  clientPhone: null,
  discount: null,
  fields: {},
  extraFields: [],
  items: [],
  leftovers: [],
};

type Source = Pick<Template, 'fields' | 'services'>;

const DISCOUNT_STEP: Step = {
  id: 'discount',
  label: 'Desconto',
  question: '',
  kind: 'discount',
  names: [],
};
/** Longer answers are somebody telling the whole quote at once, not answering a question. */
const MAX_ANSWER_WORDS = 6;
const GREETING =
  /^(?:(?:entao|oi|ola|opa|alo|bom dia|boa tarde|boa noite|teste|ok|certo)(?![a-z])[\s,.!]*)+/;
const NAME_LEAD =
  /^(?:[\s,.:]|(?:(?:o )?nome|del[ea]|do cliente|se chama|chama|e|eh|o|a|para|pra|pro|orcamento|cliente)(?![a-z]))*/;
const ANSWER_LEAD =
  /^(?:[\s,.:]|(?:e|eh|sao|vai ser|sera|fica|agora|para|pra|de|um|uma|o|a)(?![a-z\d]))*/;
const NOTE_LEAD = /^(?:[\s,.:]|(?:e|eh|sao|vai ser|sera)(?![a-z]))*/;

const tidy = (text: string) => collapseSpaces(text.replace(/[\s,.;:¦]+$/, ''));
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
const withoutLead = (text: string, lead: RegExp) =>
  tidy(text.slice(lead.exec(fold(text))?.[0].length ?? 0));

/** What the steps filled in, plus the text that did not answer the question. */
interface Answers {
  client: string | null;
  phone: string | null;
  discount: Discount | null;
  fields: Record<string, string>;
  items: ParsedItem[];
  unread: string[];
}

const isPersonName = (text: string): boolean =>
  /^[\p{L}.' -]+$/u.test(text) && wordCount(text) <= MAX_ANSWER_WORDS;

function readClient(text: string, answers: Answers) {
  const name = withoutLead(text.slice(GREETING.exec(fold(text))?.[0].length ?? 0), NAME_LEAD);
  if (isPersonName(name) && !extractVehicle(name).value) {
    answers.client = formatPersonName(name.split(/\s+/));
    return;
  }
  const { value, rest } = extractClient(`cliente ${name}`);
  answers.client = value ?? answers.client;
  answers.unread.push(value ? rest : text);
}

function readVehicle(
  field: TemplateField,
  text: string,
  yearId: string | undefined,
  answers: Answers,
) {
  const answer = withoutLead(text, ANSWER_LEAD);
  const year = new RegExp(`(?:,?\\s*(?:ano|modelo))*\\s*(${YEAR})`).exec(fold(answer));
  const name = tidy(
    year ? answer.slice(0, year.index) + answer.slice(year.index + year[0].length) : answer,
  );
  if (!name || wordCount(name) > MAX_ANSWER_WORDS || hasPrice(fold(name))) {
    answers.unread.push(text);
    return;
  }
  const spokenYear = year?.[1] ? formatYear(year[1]) : '';
  answers.fields[field.id] =
    spokenYear && !yearId ? `${formatVehicleName(name)} ${spokenYear}` : formatVehicleName(name);
  if (spokenYear && yearId) answers.fields[yearId] = spokenYear;
}

function readField(
  field: TemplateField,
  text: string,
  yearId: string | undefined,
  answers: Answers,
) {
  if (field.kind === 'vehicle') {
    readVehicle(field, text, yearId, answers);
    return;
  }
  if (field.kind === 'plate') {
    const asHeard = extractPlate(`placa ${text}`);
    const plate = asHeard.value ? asHeard : extractPlate(`placa ${withoutLead(text, ANSWER_LEAD)}`);
    if (plate.value) answers.fields[field.id] = plate.value;
    answers.unread.push(plate.value ? plate.rest : '');
    // A plate that does not look like one is shown as heard, for the user to fix.
    const heard = withoutLead(text, ANSWER_LEAD).toUpperCase();
    if (!plate.value && heard) answers.fields[field.id] = heard;
    return;
  }
  const isNote = field.kind === 'longText';
  if (isNote || !hasPrice(fold(text))) {
    const value = withoutLead(text, isNote ? NOTE_LEAD : ANSWER_LEAD);
    if (value)
      answers.fields[field.id] = field.kind === 'year' ? formatYear(value) : capitalizeFirst(value);
    return;
  }
  const { values, rest } = extractFields(`${field.label} ${text}`, [field]);
  Object.assign(answers.fields, values);
  answers.unread.push(rest);
}

/** Each "serviço 1 ..." is taken at its word, even when the name is unknown or has no price. */
const readServices = (text: string, services: Source['services']): ParsedItem[] =>
  extractItems(separateServices(text, services)).map((item) => applyCatalog(item, services));

const startingFrom = (baseline: ParsedSpeech): Answers => ({
  client: baseline.clientName,
  phone: baseline.clientPhone,
  discount: baseline.discount,
  fields: { ...baseline.fields },
  items: baseline.items,
  unread: [],
});

/** Erased on purpose, which is different from never mentioned: defaults do not come back. */
function clearStep(answers: Answers, stepId: string) {
  if (stepId === 'client') answers.client = '';
  else if (stepId === 'phone') answers.phone = '';
  else if (stepId === DISCOUNT_STEP.id) answers.discount = null;
  else answers.fields[stepId] = '';
}

function runActions(
  actions: Action[],
  fields: TemplateField[],
  services: Source['services'],
  baseline: ParsedSpeech,
): Answers {
  let answers = startingFrom(baseline);
  const yearId = fields.find((field) => field.kind === 'year')?.id;

  for (const action of actions) {
    if (action.type === 'reset') {
      answers = startingFrom(EMPTY_SPEECH);
      continue;
    }
    if (action.type === 'removeService') {
      answers.items = removeService(answers.items, action.service);
      continue;
    }
    if (action.type === 'clear') {
      clearStep(answers, action.stepId);
      continue;
    }
    const { stepId, service } = action;
    let { text } = action;
    const erase = stepId === SERVICES_STEP.id ? null : splitNamedErase(text);
    const kept = erase && removeNamed(answers.items, erase.target);
    if (kept) {
      answers.items = kept;
      text = erase.before;
      if (!text.trim()) continue;
    }
    const field = fields.find(({ id }) => id === stepId);
    if (stepId === 'client') readClient(text, answers);
    else if (stepId === 'phone') {
      const phone = extractPhone(`telefone ${text}`);
      answers.phone = phone.value ?? answers.phone;
      answers.unread.push(phone.rest);
    } else if (stepId === 'services') {
      answers.items = applyServiceAnswer(answers.items, service, text, (spoken) =>
        readServices(spoken, services),
      );
    } else if (stepId === DISCOUNT_STEP.id) {
      const discount = extractDiscount(`desconto ${text}`);
      answers.discount = discount.value ?? answers.discount;
      answers.unread.push(discount.rest);
    } else if (field) readField(field, text, yearId, answers);
    else answers.unread.push(text);
  }
  return answers;
}

/** Someone who starts with "João da Silva" is answering the first question. */
function leadingName(actions: Action[]): string | null {
  const first = actions[0];
  if (first?.type !== 'answer' || first.stepId !== 'client') return null;
  const name = tidy(first.text.slice(GREETING.exec(fold(first.text))?.[0].length ?? 0));
  const looksLikeName =
    name !== '' &&
    isPersonName(name) &&
    (/^\p{Lu}/u.test(name) || wordCount(name) <= 3) &&
    fold(name).search(SERVICE_START) !== 0 &&
    !extractVehicle(name).value;
  return looksLikeName ? formatPersonName(name.split(/\s+/)) : null;
}

function isFilled(step: Step, speech: ParsedSpeech): boolean {
  if (step.kind === 'client') return Boolean(speech.clientName);
  if (step.kind === 'phone') return Boolean(speech.clientPhone);
  if (step.kind === 'services') return speech.items.length > 0;
  return Boolean(speech.fields[step.id]);
}

/** In free speech, the app waits for whatever comes after the last thing it heard. */
function stepAfterLastFilled(steps: Step[], speech: ParsedSpeech): string {
  const last = steps.map((step) => isFilled(step, speech)).lastIndexOf(true);
  return steps[Math.min(last + 1, steps.length - 1)]?.id ?? '';
}

/**
 * Understands both ways of speaking: step by step ("João, próximo, ...") and
 * everything at once. Text that does not answer the current step goes through
 * the free-speech parser, so mixing the two also works.
 *
 * @param baseline What is already on the quote, when the speech changes an existing one.
 */
export function interpretSpeech(
  transcript: string,
  template: Source,
  baseline: ParsedSpeech = EMPTY_SPEECH,
): Interpretation {
  const text = wordsToDigits(withoutRefusedErase(transcript.normalize('NFC')));
  const asked = stepsFor(template);
  const missing = fieldsMissingFrom(template);
  const fields = [...template.fields, ...missing];
  const askedIds = new Set(asked.map((step) => step.id));
  const known = [
    ...asked.filter((step) => step.kind !== 'services'),
    ...fields.filter((field) => !askedIds.has(field.id)).map(stepFromField),
    DISCOUNT_STEP,
  ];
  const isChanging = baseline !== EMPTY_SPEECH;
  const { actions, currentStepId, isGuided, isCommanded } = segmentSpeech(
    text,
    asked,
    known,
    isChanging ? NO_STEP : undefined,
  );

  if (!isGuided) {
    const said = withoutRefusedErase(transcript);
    const erase = splitNamedErase(said);
    if (erase) {
      const before = interpretSpeech(erase.before, template, baseline);
      const kept = removeNamed(before.speech.items, erase.target);
      if (kept) return { ...before, speech: { ...before.speech, items: kept }, isCommanded: true };
    }
    const free = parseSpeech(said, template);
    // "Valor 120 reais" fills in the service that was left without a price.
    const priced = applyServiceAnswer(baseline.items, 'new', text, () => []);
    const name = free.clientName ?? leadingName(actions) ?? baseline.clientName;
    const speech = {
      ...free,
      clientName: name,
      clientPhone: free.clientPhone ?? baseline.clientPhone,
      discount: free.discount ?? baseline.discount,
      fields: { ...baseline.fields, ...free.fields },
      items: isChanging ? free.items.reduce(addOrCorrect, priced) : free.items,
      leftovers: free.leftovers.filter((piece) => fold(piece) !== fold(name ?? '')),
    };
    return { speech, currentStepId: stepAfterLastFilled(asked, speech), isCommanded };
  }

  const answers = runActions(actions, fields, template.services, baseline);
  const free = parseSpeech(
    answers.unread.filter((piece) => /[\p{L}\d]/u.test(piece)).join('. '),
    template,
  );
  const isTemplateField = (id: string) => template.fields.some((field) => field.id === id);
  const spokenExtras = missing.flatMap((field) => {
    const value = answers.fields[field.id];
    return value ? [{ ...field, defaultValue: value }] : [];
  });
  return {
    speech: {
      clientName: answers.client ?? free.clientName,
      clientPhone: answers.phone ?? free.clientPhone,
      discount: answers.discount ?? free.discount,
      fields: {
        ...free.fields,
        ...Object.fromEntries(
          Object.entries(answers.fields).filter(
            ([id]) => isTemplateField(id) || id in baseline.fields,
          ),
        ),
      },
      extraFields: [
        ...spokenExtras,
        ...free.extraFields.filter(({ id }) => !spokenExtras.some((extra) => extra.id === id)),
      ],
      items: [...answers.items, ...free.items],
      leftovers: free.leftovers,
    },
    currentStepId,
    isCommanded,
  };
}
