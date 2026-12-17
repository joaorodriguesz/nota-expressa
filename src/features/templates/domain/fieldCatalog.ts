import { collapseSpaces, fold } from '@/shared/utils/text';

import type { FieldKind, FieldSection, TemplateField } from './template';

type CatalogEntry = Omit<TemplateField, 'id' | 'defaultValue'>;

const entry = (
  label: string,
  kind: FieldKind,
  section: FieldSection,
  aliases: string[] = [],
): CatalogEntry => ({ label, kind, section, aliases });

/** Fields the app already knows how to recognize in speech, offered as one-tap suggestions. */
export const FIELD_CATALOG = {
  address: entry('Endereço', 'address', 'details', ['local da obra', 'local do serviço']),
  vehicle: entry('Veículo', 'vehicle', 'details', ['modelo do carro', 'modelo do veículo']),
  year: entry('Ano / modelo', 'year', 'details', ['ano modelo', 'ano do carro', 'ano']),
  plate: entry('Placa', 'plate', 'details', ['placa do carro', 'placa do veículo']),
  device: entry('Aparelho', 'text', 'details', ['modelo do aparelho']),
  defect: entry('Defeito', 'text', 'details', ['problema']),
  eventDate: entry('Data do evento', 'text', 'details', [
    'data da festa',
    'dia da festa',
    'dia do evento',
  ]),
  guests: entry('Convidados', 'text', 'details', [
    'número de convidados',
    'quantidade de convidados',
  ]),
  deadline: entry('Prazo', 'duration', 'conditions', [
    'prazo de execução',
    'prazo de entrega',
    'prazo para entrega',
    'fica pronto em',
  ]),
  payment: entry('Pagamento', 'longText', 'conditions', [
    'forma de pagamento',
    'condição de pagamento',
    'condições de pagamento',
  ]),
  warranty: entry('Garantia', 'duration', 'conditions'),
  notes: entry('Observações', 'longText', 'conditions', ['observação']),
  maintenance: entry('Manutenção', 'longText', 'conditions', ['cuidados depois do serviço']),
  validity: entry('Validade', 'duration', 'header', ['validade do orçamento', 'válido por']),
} satisfies Record<string, CatalogEntry>;

export type CatalogKey = keyof typeof FIELD_CATALOG;

export function fieldFromCatalog(key: CatalogKey, defaultValue = ''): TemplateField {
  return { id: key, defaultValue, ...FIELD_CATALOG[key] };
}

/** Builds a field from a name the user typed, reusing catalog knowledge when it matches. */
export function fieldFromLabel(id: string, rawLabel: string): TemplateField {
  const label = collapseSpaces(rawLabel);
  const known = Object.values(FIELD_CATALOG).find((item) =>
    [item.label, ...item.aliases].some((name) => fold(name) === fold(label)),
  );
  return known
    ? { id, defaultValue: '', ...known, label, aliases: [known.label, ...known.aliases] }
    : { id, label, kind: 'text', section: 'conditions', aliases: [], defaultValue: '' };
}
