import type { Discount } from '@/features/quotes/domain/quote';
import {
  FIELD_CATALOG,
  fieldFromCatalog,
  type CatalogKey,
} from '@/features/templates/domain/fieldCatalog';
import type { Template, TemplateField } from '@/features/templates/domain/template';

import { fold } from '@/shared/utils/text';

import { extractClient } from './extractClient';
import { extractDiscount } from './extractDiscount';
import { extractFields } from './extractFields';
import { extractItems, type ParsedItem } from './extractItems';
import { extractPhone } from './extractPhone';
import { extractVehicleFields } from './extractVehicleFields';
import { wordsToDigits } from './numbers';
import { SERVICE_START } from './serviceWords';
import { applyCatalog, matchService, separateServices } from './serviceMatcher';

export interface ParsedSpeech {
  clientName: string | null;
  clientPhone: string | null;
  discount: Discount | null;
  /** Field id -> spoken value. Fields that were not mentioned are absent. */
  fields: Record<string, string>;
  /** Common fields the user mentioned even though the template does not have them. */
  extraFields: TemplateField[];
  items: ParsedItem[];
  /** Pieces that are neither data nor a service. They never reach the quote by themselves. */
  leftovers: string[];
}

/** Fields people mention even when the template does not ask for them. */
const ALWAYS_UNDERSTOOD: CatalogKey[] = [
  'address',
  'deadline',
  'payment',
  'warranty',
  'validity',
  'notes',
];

export function fieldsMissingFrom(template: Pick<Template, 'fields'>): TemplateField[] {
  const known = new Set(template.fields.flatMap((field) => [field.label, ...field.aliases]));
  return ALWAYS_UNDERSTOOD.filter(
    (key) =>
      ![FIELD_CATALOG[key].label, ...FIELD_CATALOG[key].aliases].some((name) => known.has(name)),
  ).map((key) => fieldFromCatalog(key));
}

/**
 * Turns free speech into quote data, entirely on the device.
 *
 * Each step removes what it recognized from the text, so whatever is left at
 * the end can only be services and products.
 */
export function parseSpeech(
  transcript: string,
  template: Pick<Template, 'fields' | 'services'>,
): ParsedSpeech {
  const missing = fieldsMissingFrom(template);
  const text = wordsToDigits(transcript.normalize('NFC'));

  const phone = extractPhone(text);
  const discount = extractDiscount(phone.rest);
  const vehicle = extractVehicleFields(discount.rest, template.fields);
  const client = extractClient(vehicle.rest);
  const separated = separateServices(client.rest, template.services);
  const { values, rest } = extractFields(separated, [...template.fields, ...missing]);

  const found = extractItems(rest).map((item) => applyCatalog(item, template.services));
  const isService = (item: ParsedItem) =>
    item.issue !== 'missing-price' ||
    matchService(item.name, template.services) !== null ||
    fold(item.name).search(SERVICE_START) === 0;

  const spoken = { ...values, ...vehicle.values };
  return {
    clientName: client.value,
    clientPhone: phone.value,
    discount: discount.value,
    fields: Object.fromEntries(
      template.fields.flatMap(({ id }) => (spoken[id] ? [[id, spoken[id]]] : [])),
    ),
    extraFields: missing.flatMap((field) =>
      spoken[field.id] ? [{ ...field, defaultValue: spoken[field.id] ?? '' }] : [],
    ),
    items: found.filter(isService),
    leftovers: found.filter((item) => !isService(item)).map((item) => item.name),
  };
}
