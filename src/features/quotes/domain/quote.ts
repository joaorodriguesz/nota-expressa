import type { FieldSection } from '@/features/templates/domain/template';
import type { ThemeColor } from '@/shared/theme/theme';
import type { Cents } from '@/shared/utils/money';

/** Why an item deserves a second look before being sent. */
export type ItemIssue = 'missing-price' | 'ambiguous-price' | 'ai-suggestion';

export interface QuoteItem {
  id: string;
  name: string;
  /** What the service includes. Printed next to the name. */
  details: string;
  quantity: number;
  /** Short unit such as "m²" or "hora". Empty for plain units. */
  unit: string;
  unitPrice: Cents;
  issue?: ItemIssue;
}

export type Discount = { kind: 'amount'; amount: Cents } | { kind: 'percent'; percent: number };

export interface QuoteField {
  id: string;
  label: string;
  section: FieldSection;
  value: string;
}

export type DeliveryChannel = 'whatsapp-message' | 'pdf';

/** One entry of the "sent to whom and when" history. Immutable once recorded. */
export interface Delivery {
  id: string;
  sentAt: string;
  channel: DeliveryChannel;
  recipientName: string;
  recipientPhone: string;
  total: Cents;
}

export interface Quote {
  id: string;
  /** Short code derived from the id, easy to read aloud and to search. */
  code: string;
  templateId: string;
  templateName: string;
  color: ThemeColor;
  createdAt: string;
  updatedAt: string;
  clientName: string;
  clientPhone: string;
  items: QuoteItem[];
  discount: Discount | null;
  /** Copied from the template so later template edits never change past quotes. */
  fields: QuoteField[];
  transcript: string;
  deliveries: Delivery[];
}
