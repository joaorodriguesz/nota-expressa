import type { FieldKind, Template, TemplateField } from '@/features/templates/domain/template';

/** One thing the app asks for. The order follows how a quote is told out loud. */
export interface Step {
  id: string;
  label: string;
  question: string;
  kind: FieldKind | 'client' | 'phone' | 'services' | 'discount';
  /** Other ways of calling this step, besides its label. */
  names: string[];
}

const QUESTIONS: Record<string, string> = {
  vehicle: 'Qual é o carro?',
  plate: 'Qual é a placa?',
  address: 'Qual é o endereço?',
  payment: 'Como vai ser o pagamento?',
  deadline: 'Qual é o prazo?',
  warranty: 'Qual é a garantia?',
  notes: 'Alguma observação?',
};
/** Understood when mentioned, but not worth a question of their own. */
const NOT_ASKED = new Set(['maintenance', 'validity']);

export const SERVICES_STEP: Step = {
  id: 'services',
  label: 'Serviços e preços',
  question: 'Quais são os serviços?',
  kind: 'services',
  names: [],
};

const EXTRA_NAMES: Partial<Record<FieldKind, string[]>> = {
  vehicle: ['carro', 'moto'],
  duration: [],
};

export const stepFromField = (field: TemplateField): Step => ({
  id: field.id,
  label: field.label,
  question: QUESTIONS[field.id] ?? `${field.label}?`,
  kind: field.kind,
  names: [...field.aliases, ...(EXTRA_NAMES[field.kind] ?? [])],
});

/** The car year is said together with the car ("Honda Civic 2022"), so it is not asked apart. */
const isAsked = (field: TemplateField) => field.kind !== 'year' && !NOT_ASKED.has(field.id);

export function stepsFor(template: Pick<Template, 'fields'>): Step[] {
  const asked = template.fields.filter(isAsked).map(stepFromField);
  const isDetail = (step: Step) =>
    template.fields.some((field) => field.id === step.id && field.section === 'details');
  return [
    {
      id: 'client',
      label: 'Cliente',
      question: 'Qual é o nome do cliente?',
      kind: 'client',
      names: ['nome do cliente', 'nome'],
    },
    {
      id: 'phone',
      label: 'Telefone',
      question: 'Qual é o telefone?',
      kind: 'phone',
      names: ['celular', 'whatsapp', 'número do telefone', 'contato'],
    },
    ...asked.filter(isDetail),
    SERVICES_STEP,
    ...asked.filter((step) => !isDetail(step)),
  ];
}
