import type { TemplateField } from '@/features/templates/domain/template';
import { capitalizeFirst, collapseSpaces, escapeRegExp, fold } from '@/shared/utils/text';

import { BOUNDARY, cutOut } from './boundary';
import { formatYear, YEAR } from './extractVehicle';
import { findPrices } from './price';

const DURATION =
  '(?:ate )?(?:\\d+|uma?)(?: a \\d+)? (?:dias? uteis|dias? corridos|dias?|semanas?|mes(?:es)?|horas?|anos?)';
const LEADING_VERB =
  /^[\s:,]*(?:(?:e|eh|sao|de|vai ser|sera|fica|do cliente|da cliente|da obra|do servico)\s+)*/;
const TRAILING_CONNECTORS = /(?:[\s,.;]+(?:e|com|o|a|os|as|mais|tambem|no|na|do|da))*[\s,.;]*$/;
const STREET_NUMBER =
  /^[^\d¦]*?\d+(?:\s*,?\s*(?:apto|apartamento|casa|bloco|fundos|sobrado)(?:\s+\w+)?)?(?:\s*,?\s*bairro(?:\s+\p{L}+){1,2})?/u;

interface Marker {
  field: TemplateField;
  start: number;
  valueStart: number;
}

const namesOf = (field: TemplateField) =>
  [field.label, ...field.aliases].map((name) => escapeRegExp(fold(name)));

/** Finds where each field is mentioned, preferring the longest name at any position. */
function findMarkers(folded: string, fields: TemplateField[]): Marker[] {
  const markers: Marker[] = [];
  for (const field of fields) {
    const names = namesOf(field).sort((a, b) => b.length - a.length);
    // "garantia de 1 ano" is not about the year of the car, so a year must follow its name.
    const required = field.kind === 'year' ? `(?=[\\s:]+(?:e |de )?${YEAR})` : '';
    const pattern = new RegExp(
      `(?<![\\p{L}\\d])(?:${names.join('|')})(?![\\p{L}\\d])${required}`,
      'gu',
    );
    for (const match of folded.matchAll(pattern)) {
      markers.push({ field, start: match.index, valueStart: match.index + match[0].length });
    }
  }
  return markers
    .sort((a, b) => a.start - b.start || b.valueStart - a.valueStart)
    .filter(
      (marker, index, all) => index === 0 || marker.start >= (all[index - 1]?.valueStart ?? 0),
    );
}

/** First words of most services, used to notice where a field ends and an item begins. */
const SERVICE_START =
  /(?<!\S)(?:troca|conserto|reparo|limpeza|pintura|lavagem|polimento|revisao|reforma|montagem|servico|visita|mao de obra|\p{L}{3,}cao)(?!\p{L})/u;

/** When an item follows the field, finds where that item starts. */
function endBeforeItem(segment: string): number {
  const price = findPrices(segment)[0];
  if (!price) return segment.length;
  const before = segment.slice(0, price.start);
  const separator = Math.max(before.lastIndexOf(', '), before.lastIndexOf('. '));
  if (separator > 0) return separator;
  const quantities = [...before.matchAll(/(?<!\S)(?:\d+|uma?)\s+\p{L}/gu)];
  const service = before.slice(1).search(SERVICE_START) + 1;
  return quantities[quantities.length - 1]?.index ?? (service > 0 ? service : segment.length);
}

/** Length of the value inside `segment`, which spans up to the next field mentioned. */
function valueLength(segment: string, field: TemplateField): number {
  const sentenceEnd = segment.search(new RegExp(`\\.\\s|${BOUNDARY}`));
  const sentence = sentenceEnd > 0 ? segment.slice(0, sentenceEnd) : segment;

  switch (field.kind) {
    case 'duration': {
      const match = new RegExp(`^(?:em )?${DURATION}`).exec(sentence);
      return match ? match[0].length : endBeforeItem(sentence);
    }
    case 'address': {
      if (findPrices(sentence).length === 0) return sentence.length;
      return STREET_NUMBER.exec(sentence)?.[0].length ?? endBeforeItem(sentence);
    }
    case 'longText':
      return sentence.length;
    case 'year':
      return new RegExp(`^${YEAR}`).exec(sentence)?.[0].length ?? 0;
    case 'plate':
    case 'vehicle':
    case 'text':
      return endBeforeItem(sentence);
  }
}

/** "com 90 dias de garantia": the value comes before the name of the field. */
function extractLeadingDurations(
  text: string,
  fields: TemplateField[],
  values: Map<string, string>,
) {
  let rest = text;
  for (const field of fields.filter((item) => item.kind === 'duration')) {
    const pattern = new RegExp(
      `(?:\\bcom )?\\b(${DURATION}) de (?:${namesOf(field).join('|')})(?!\\p{L})`,
      'u',
    );
    const match = pattern.exec(fold(rest));
    const value = match?.[1];
    if (!match || !value) continue;
    values.set(field.id, value.replace('uteis', 'úteis').replace('mes ', 'mês '));
    rest = cutOut(rest, match.index, match.index + match[0].length);
  }
  return rest;
}

export interface FieldExtraction {
  values: Record<string, string>;
  rest: string;
}

/** Pulls the template fields out of the speech using their own names as anchors. */
export function extractFields(text: string, fields: TemplateField[]): FieldExtraction {
  const values = new Map<string, string>();
  const source = extractLeadingDurations(text, fields, values);
  const folded = fold(source);
  const markers = findMarkers(folded, fields);
  let rest = '';
  let cursor = 0;

  markers.forEach((marker, index) => {
    const segmentEnd = markers[index + 1]?.start ?? source.length;
    if (marker.start < cursor) return;
    const lead = LEADING_VERB.exec(folded.slice(marker.valueStart, segmentEnd))?.[0].length ?? 0;
    const start = marker.valueStart + lead;
    const end = start + valueLength(folded.slice(start, segmentEnd), marker.field);
    const raw = source.slice(start, end);
    const value = collapseSpaces(raw.slice(0, TRAILING_CONNECTORS.exec(fold(raw))?.index));

    if (value) {
      const isYear = marker.field.kind === 'year';
      values.set(marker.field.id, isYear ? formatYear(value) : capitalizeFirst(value));
    }
    rest += `${source.slice(cursor, marker.start)} ${BOUNDARY} `;
    cursor = end;
  });

  return { values: Object.fromEntries(values), rest: rest + source.slice(cursor) };
}
