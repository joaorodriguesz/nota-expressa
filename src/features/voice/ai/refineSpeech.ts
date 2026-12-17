import type { CatalogService, Template, TemplateField } from '@/features/templates/domain/template';
import { capitalizeFirst, fold } from '@/shared/utils/text';

import type { ParsedItem } from '../parser/extractItems';
import { wordsToDigits } from '../parser/numbers';
import type { ParsedSpeech } from '../parser/parseSpeech';
import { applyCatalog, matchService } from '../parser/serviceMatcher';
import type { TextModel } from './textModel';

interface SuggestedItem {
  service: string;
  quantity: number;
  reais: number;
}

interface Suggestion {
  client: string;
  /** Field id -> what was said about it. */
  fields: Record<string, string>;
  items: SuggestedItem[];
}

const schemaFor = (fields: TemplateField[]) => ({
  type: 'object',
  properties: {
    client: { type: 'string' },
    fields: {
      type: 'object',
      properties: Object.fromEntries(fields.map(({ id }) => [id, { type: 'string' }])),
      required: fields.map(({ id }) => id),
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          service: { type: 'string' },
          quantity: { type: 'number' },
          reais: { type: 'number' },
        },
        required: ['service', 'quantity', 'reais'],
      },
    },
  },
  required: ['client', 'fields', 'items'],
});

/** A service name this long, or with a verb in it, is a whole sentence the rules could not split. */
const MAX_NAME_WORDS = 6;
/** Shorter leftovers are small talk, such as "muito obrigado". */
const MIN_LEFTOVER_WORDS = 3;
const SENTENCE_WORD =
  /(?<![a-z])(?:vai|vou|quer|queria|fica|ficou|custa|cobrar|cobro|faz|fazer|aquel[ea]|el[ea]|del[ea]|e)(?![a-z])/;

const isSentence = (item: ParsedItem, services: CatalogService[]): boolean => {
  if (matchService(item.name, services)?.isWholeName) return false;
  const name = item.name.toLowerCase();
  return (
    name.split(/\s+/).length > MAX_NAME_WORDS ||
    SENTENCE_WORD.test(fold(name.replace(/\se\s/g, ' '))) ||
    /\sé\s/.test(name)
  );
};

type Source = Pick<Template, 'services' | 'fields'>;

/** Texts that come ready from the template are not worth asking about. */
const askedFields = ({ fields }: Source) => fields.filter(({ section }) => section !== 'header');

/** True when the speech was too loose for the rules, which is when the model is worth the wait. */
export const hasDoubts = (speech: ParsedSpeech, { services }: Source): boolean =>
  !speech.clientName ||
  speech.items.length === 0 ||
  speech.leftovers.some((piece) => piece.split(/\s+/).length >= MIN_LEFTOVER_WORDS) ||
  speech.items.some((item) => item.issue !== undefined || isSentence(item, services));

const buildPrompt = (transcript: string, template: Source): string =>
  [
    'Um prestador de serviço ditou um orçamento. Extraia os dados e responda só com JSON:',
    '{"client": "nome do cliente", "fields": {"payment": "Pix"}, "items": [{"service": "nome do serviço", "quantity": 1, "reais": 120}]}',
    'Regras:',
    '- Use só o que foi dito. Cliente não dito: "". Preço não dito: 0. Nunca calcule nem invente preço.',
    '- reais é o preço de cada unidade. quantity é 1 quando não for dita.',
    `- fields: ${askedFields(template)
      .map(({ id, label }) => `${id} = ${label}`)
      .join(', ')}. O que não foi dito fica "".`,
    '- O que vai em fields, o telefone e o desconto não são serviços.',
    '- "Próximo" e "serviço 1" são comandos de voz, não fazem parte dos dados.',
    `- Se o serviço for um destes, use o nome igual: ${template.services.map((service) => service.name).join('; ')}.`,
    '- Se não for, use poucas palavras ditas pela pessoa.',
    `Fala: """${transcript}"""`,
  ].join('\n');

const isSuggestedItem = (value: unknown): value is SuggestedItem => {
  const item = value as Partial<SuggestedItem> | null;
  return (
    typeof item?.service === 'string' &&
    item.service.trim() !== '' &&
    typeof item.reais === 'number' &&
    typeof item.quantity === 'number'
  );
};

function parseSuggestion(json: string): Suggestion | null {
  try {
    const value = JSON.parse(json) as Partial<Record<keyof Suggestion, unknown>>;
    return {
      client: typeof value.client === 'string' ? value.client.trim() : '',
      fields: Object.fromEntries(
        Object.entries(value.fields ?? {}).filter(([, text]) => typeof text === 'string' && text),
      ) as Record<string, string>,
      items: Array.isArray(value.items) ? value.items.filter(isSuggestedItem) : [],
    };
  } catch {
    return null;
  }
}

/** Models make things up, so nothing is accepted unless the user really said it. */
function wasSaid(transcript: string) {
  const words = new Set(fold(wordsToDigits(transcript)).match(/[a-z]+|\d[\d.,]*\d|\d/g));
  const numbers = new Set(
    [...words].map((word) => Number(word.replace(/\./g, '').replace(',', '.'))),
  );
  return {
    words: (text: string) => (fold(text).match(/[a-z]+/g) ?? []).every((word) => words.has(word)),
    number: (value: number) => numbers.has(value),
    text: (text: string) =>
      (fold(wordsToDigits(text)).match(/[a-z]+|\d[\d.,]*\d|\d/g) ?? []).every((word) =>
        words.has(word),
      ),
  };
}

function toItems(
  suggested: SuggestedItem[],
  transcript: string,
  services: CatalogService[],
): ParsedItem[] | null {
  const said = wasSaid(transcript);
  const isTrustworthy = ({ service, quantity, reais }: SuggestedItem) =>
    (said.words(service) || services.some(({ name }) => fold(name) === fold(service))) &&
    (reais === 0 || said.number(reais)) &&
    (quantity === 1 || said.number(quantity));
  if (suggested.length === 0 || !suggested.every(isTrustworthy)) return null;

  return suggested.map(({ service, quantity, reais }) =>
    applyCatalog(
      {
        name: service.charAt(0).toUpperCase() + service.slice(1),
        details: '',
        quantity,
        unit: '',
        unitPrice: Math.round(reais * 100),
        issue: reais === 0 ? 'missing-price' : 'ai-suggestion',
      },
      services,
    ),
  );
}

/** The model may not drop a price the rules had already found. */
const keepsPrices = (before: ParsedItem[], after: ParsedItem[]): boolean =>
  before.every(
    (item) => item.unitPrice === 0 || after.some((other) => other.unitPrice === item.unitPrice),
  );

function applySuggestion(
  speech: ParsedSpeech,
  { client, fields, items: suggested }: Suggestion,
  transcript: string,
  template: Source,
): ParsedSpeech {
  const { services } = template;
  const said = wasSaid(transcript);
  const isClientSaid = client !== '' && said.words(client);
  const needsItems = hasDoubts({ ...speech, clientName: 'known' }, template);
  const newFields = askedFields(template)
    .map(({ id }) => [id, fields[id]?.trim() ?? ''] as const)
    .filter(([id, value]) => value !== '' && !speech.fields[id] && said.text(value))
    .map(([id, value]) => [id, capitalizeFirst(value)]);
  const items = needsItems ? toItems(suggested, transcript, services) : null;
  return {
    ...speech,
    clientName: isClientSaid ? client : speech.clientName,
    fields: { ...speech.fields, ...Object.fromEntries(newFields) },
    items: items && keepsPrices(speech.items, items) ? items : speech.items,
  };
}

/** Resolves to null when time runs out. */
async function withTimeout<T>(work: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([work, expired]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Second opinion for loose speech. The rules answer first because they are
 * instant; the model only reads what they could not split. Anything that goes
 * wrong returns the original result, so it can help but never get in the way.
 */
export async function refineSpeech(
  transcript: string,
  speech: ParsedSpeech,
  template: Source,
  getModel: () => Promise<TextModel | null>,
): Promise<ParsedSpeech> {
  if (!hasDoubts(speech, template)) return speech;
  try {
    const model = await getModel();
    if (!model) return speech;
    const answer = await withTimeout(
      model.complete(buildPrompt(transcript, template), schemaFor(askedFields(template))),
      model.timeoutMs,
    );
    const suggestion = answer === null ? null : parseSuggestion(answer);
    return suggestion ? applySuggestion(speech, suggestion, transcript, template) : speech;
  } catch {
    return speech;
  }
}
