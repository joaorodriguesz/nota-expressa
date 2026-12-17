import { createId } from '@/shared/utils/id';

import { DEFAULT_VALIDITY } from './defaultTemplates';
import { fieldFromCatalog } from './fieldCatalog';
import type { Template } from './template';

/** Starting point for a new template, with what almost every quote needs. */
export const createTemplate = (): Template => ({
  id: createId(),
  name: '',
  color: 'green',
  fields: [
    fieldFromCatalog('deadline'),
    fieldFromCatalog('payment'),
    fieldFromCatalog('validity', DEFAULT_VALIDITY),
  ],
  services: [],
  example:
    'Orçamento para o João da Silva. Limpeza do jardim 150 reais, 3 mudas a 20 reais cada. Prazo 2 dias. Pagamento no Pix.',
});
