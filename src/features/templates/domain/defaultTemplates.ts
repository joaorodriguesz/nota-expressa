import { fieldFromCatalog } from './fieldCatalog';
import type { CatalogService, Template } from './template';

export const DEFAULT_VALIDITY = '7 dias';

const service = (id: string, name: string, details = ''): CatalogService => ({
  id,
  name,
  details,
  price: 0,
});

/** Installed on first launch. The user can edit it and create others. */
export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'auto-detailing',
    name: 'Estética automotiva',
    color: 'violet',
    example:
      'Orçamento para o João da Silva. Honda Civic 2022, placa ABC1D23. Lavagem detalhada 120 reais, higienização interna 280 reais, polimento comercial 450 reais. Desconto de 10%. Prazo 2 dias úteis.',
    services: [
      service(
        'detailed-wash',
        'Lavagem detalhada',
        'Pré-lavagem, limpeza externa, rodas, pneus e acabamento.',
      ),
      service(
        'interior-cleaning',
        'Higienização interna',
        'Limpeza de bancos, carpetes, painel, portas e console.',
      ),
      service(
        'commercial-polish',
        'Polimento comercial',
        'Correção de imperfeições leves e recuperação do brilho.',
      ),
      service(
        'ceramic-coating',
        'Vitrificação de pintura',
        'Proteção cerâmica, brilho e repelência à água.',
      ),
      service(
        'tire-finish',
        'Acabamento de pneus',
        'Aplicação de produto para acabamento e proteção.',
      ),
    ],
    fields: [
      fieldFromCatalog('vehicle'),
      fieldFromCatalog('year'),
      fieldFromCatalog('plate'),
      fieldFromCatalog('payment', 'PIX ou débito à vista. Crédito em até 3x sem juros.'),
      fieldFromCatalog(
        'deadline',
        '2 dias úteis, sujeito à avaliação e confirmação do agendamento.',
      ),
      fieldFromCatalog(
        'notes',
        'Valores sujeitos à avaliação presencial. Serviços adicionais somente com aprovação prévia.',
      ),
      fieldFromCatalog(
        'maintenance',
        'A vitrificação requer cuidados específicos. As orientações serão fornecidas na entrega.',
      ),
      fieldFromCatalog('validity', DEFAULT_VALIDITY),
    ],
  },
];
