import type { ThemeColor } from '@/shared/theme/theme';
import type { Cents } from '@/shared/utils/money';

/** Tells the voice parser how to read the field and how much of the speech belongs to it. */
export type FieldKind = 'text' | 'longText' | 'duration' | 'address' | 'vehicle' | 'year' | 'plate';

/** Where the field is printed: next to the client, at the top, or under the total. */
export type FieldSection = 'header' | 'details' | 'conditions';

export interface TemplateField {
  id: string;
  label: string;
  kind: FieldKind;
  section: FieldSection;
  /** Other ways people say the label out loud. */
  aliases: string[];
  /** Used when the field is not mentioned in the speech. */
  defaultValue: string;
}

/**
 * A service the user often sells. Beyond saving typing, the list is the
 * vocabulary that helps the app hear and correct service names.
 */
export interface CatalogService {
  id: string;
  name: string;
  details: string;
  /** Used when the service is mentioned without a price. Zero means "always ask". */
  price: Cents;
}

export interface Template {
  id: string;
  name: string;
  color: ThemeColor;
  fields: TemplateField[];
  services: CatalogService[];
  /** A sentence the user can imitate when recording. */
  example: string;
}
