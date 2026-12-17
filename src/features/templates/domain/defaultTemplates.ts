import { fieldFromCatalog } from './fieldCatalog';
import type { CatalogService, Template } from './template';

export const DEFAULT_VALIDITY = '7 dias';

const service = (id: string, name: string, details = ''): CatalogService => ({
  id,
  name,
  details,
  price: 0,
});

/** Ready-to-use templates installed on first launch. The user can edit or delete any of them. */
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
  {
    id: 'construction',
    name: 'Obra e pintura',
    color: 'orange',
    example:
      'Orçamento para o João Silva. Pintura da sala 800 reais, 40 metros quadrados de piso a 35 reais o metro. Prazo 10 dias. Pagamento metade na entrada e metade no final.',
    services: [
      service('pintura', 'Pintura'),
      service('assentamento-de-piso', 'Assentamento de piso'),
      service('reboco', 'Reboco'),
      service('reforma-do-banheiro', 'Reforma do banheiro'),
      service('mao-de-obra', 'Mão de obra'),
    ],
    fields: [
      fieldFromCatalog('address'),
      fieldFromCatalog('deadline'),
      fieldFromCatalog('payment'),
      fieldFromCatalog('validity', DEFAULT_VALIDITY),
    ],
  },
  {
    id: 'electrical-plumbing',
    name: 'Elétrica e hidráulica',
    color: 'blue',
    example:
      'Orçamento para a Maria Souza. 3 tomadas a 25 reais cada, instalação do chuveiro 150 reais. Garantia 90 dias. Pagamento no Pix.',
    services: [
      service('instalacao-de-tomada', 'Instalação de tomada'),
      service('instalacao-do-chuveiro', 'Instalação do chuveiro'),
      service('troca-de-disjuntor', 'Troca de disjuntor'),
      service('troca-de-torneira', 'Troca de torneira'),
      service('desentupimento', 'Desentupimento'),
    ],
    fields: [
      fieldFromCatalog('address'),
      fieldFromCatalog('deadline'),
      fieldFromCatalog('warranty', '90 dias'),
      fieldFromCatalog('payment'),
      fieldFromCatalog('validity', DEFAULT_VALIDITY),
    ],
  },
  {
    id: 'auto-repair',
    name: 'Oficina',
    color: 'red',
    example:
      'Orçamento para o Carlos Lima. Veículo Gol 2015. Troca de óleo 180 reais, 4 velas a 35 reais cada, mão de obra 250 reais. Prazo 2 dias.',
    services: [
      service('troca-de-oleo', 'Troca de óleo'),
      service('alinhamento-e-balanceamento', 'Alinhamento e balanceamento'),
      service('pastilha-de-freio', 'Pastilha de freio'),
      service('mao-de-obra', 'Mão de obra'),
    ],
    fields: [
      fieldFromCatalog('vehicle'),
      fieldFromCatalog('plate'),
      fieldFromCatalog('deadline'),
      fieldFromCatalog('warranty', '90 dias'),
      fieldFromCatalog('payment'),
      fieldFromCatalog('validity', DEFAULT_VALIDITY),
    ],
  },
  {
    id: 'repairs',
    name: 'Conserto de aparelhos',
    color: 'green',
    example:
      'Orçamento para a Ana Costa. Aparelho geladeira Consul. Defeito não gela. Troca do motor 450 reais, gás 120 reais. Prazo 3 dias.',
    services: [
      service('troca-do-motor', 'Troca do motor'),
      service('carga-de-gas', 'Carga de gás'),
      service('limpeza-completa', 'Limpeza completa'),
      service('visita-tecnica', 'Visita técnica'),
    ],
    fields: [
      fieldFromCatalog('device'),
      fieldFromCatalog('defect'),
      fieldFromCatalog('deadline'),
      fieldFromCatalog('warranty', '90 dias'),
      fieldFromCatalog('payment'),
      fieldFromCatalog('validity', DEFAULT_VALIDITY),
    ],
  },
  {
    id: 'food-events',
    name: 'Festas e encomendas',
    color: 'pink',
    example:
      'Orçamento para a Paula Dias. 200 salgados a 1 real cada, um bolo de 3 quilos 240 reais. Data do evento 20 de janeiro. Pagamento metade agora e metade na entrega.',
    services: [
      service('salgados', 'Salgados'),
      service('docinhos', 'Docinhos'),
      service('bolo', 'Bolo'),
      service('kit-festa', 'Kit festa'),
    ],
    fields: [
      fieldFromCatalog('eventDate'),
      fieldFromCatalog('address'),
      fieldFromCatalog('payment'),
      fieldFromCatalog('notes'),
      fieldFromCatalog('validity', DEFAULT_VALIDITY),
    ],
  },
  {
    id: 'general',
    name: 'Serviço geral',
    color: 'black',
    example:
      'Orçamento para o Pedro Alves. Limpeza do terreno 300 reais, duas diárias a 200 reais. Pagamento no final do serviço.',
    services: [
      service('diaria', 'Diária'),
      service('limpeza-do-terreno', 'Limpeza do terreno'),
      service('mao-de-obra', 'Mão de obra'),
    ],
    fields: [
      fieldFromCatalog('deadline'),
      fieldFromCatalog('payment'),
      fieldFromCatalog('notes'),
      fieldFromCatalog('validity', DEFAULT_VALIDITY),
    ],
  },
];
