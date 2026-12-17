import type { Template } from '@/features/templates/domain/template';

/** iOS ignores long lists, so the most specific terms come first. */
const MAX_TERMS = 100;
const COMMON_TERMS = ['orçamento', 'cliente', 'telefone', 'desconto', 'mão de obra'];

/** Words given to the recognizer in advance so it favors them when in doubt. */
export function vocabularyFor(template: Pick<Template, 'services' | 'fields'>): string[] {
  const terms = [
    ...template.services.map((service) => service.name),
    ...template.fields.map((field) => field.label),
    ...COMMON_TERMS,
  ];
  return [...new Set(terms)].slice(0, MAX_TERMS);
}
