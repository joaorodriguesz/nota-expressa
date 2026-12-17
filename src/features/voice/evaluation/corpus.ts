/**
 * Sentences written the way phone recognizers deliver them: little or no
 * punctuation, digits mixed with words, missing capitals and misheard words.
 *
 * When the app gets a real quote wrong, add the transcript here with the right
 * answer before touching the parser.
 */
export interface EvaluationCase {
  templateId: string;
  speech: string;
  expected: {
    client?: string;
    phone?: string;
    fields?: Record<string, string>;
    discount?: string;
    /** [name, quantity, unit price in cents]. Price 0 means "ask the user". */
    items: [name: string, quantity: number, unitPrice: number][];
  };
}

const detailing = (speech: string, expected: EvaluationCase['expected']): EvaluationCase => ({
  templateId: 'auto-detailing',
  speech,
  expected,
});

export const CORPUS: EvaluationCase[] = [
  detailing(
    'orçamento para o João da Silva telefone 48 99999-9999 Honda Civic 2022 placa ABC 1D23 lavagem detalhada 120 reais higienização interna 280 reais polimento comercial 450 reais vitrificação de pintura 650 reais acabamento de pneus 50 reais desconto de 10%',
    {
      client: 'João da Silva',
      phone: '48999999999',
      fields: { vehicle: 'Honda Civic', year: '2022', plate: 'ABC-1D23' },
      discount: '10%',
      items: [
        ['Lavagem detalhada', 1, 12000],
        ['Higienização interna', 1, 28000],
        ['Polimento comercial', 1, 45000],
        ['Vitrificação de pintura', 1, 65000],
        ['Acabamento de pneus', 1, 5000],
      ],
    },
  ),
  detailing(
    'faz um orçamento aí pra Dona Márcia é um Corolla 2019 placa q r s 4 e 56 ela quer higienização interna por 300 reais e polimento comercial por R$ 500 prazo três dias',
    {
      client: 'Dona Márcia',
      fields: { vehicle: 'Corolla', year: '2019', plate: 'QRS-4E56', deadline: '3 dias' },
      items: [
        ['Higienização interna', 1, 30000],
        ['Polimento comercial', 1, 50000],
      ],
    },
  ),
  detailing(
    'cliente Rafael Nunes carro HB20 ano 2021 igienização interna 250 reais vitrificacão de pintura 700',
    {
      client: 'Rafael Nunes',
      fields: { vehicle: 'HB20', year: '2021' },
      items: [
        ['Higienização interna', 1, 25000],
        ['Vitrificação de pintura', 1, 70000],
      ],
    },
  ),
  detailing(
    'orçamento para Bruno lavagem detalhada cento e vinte reais e vitrificação seiscentos e cinquenta reais',
    {
      client: 'Bruno',
      items: [
        ['Lavagem detalhada', 1, 12000],
        ['Vitrificação de pintura', 1, 65000],
      ],
    },
  ),
  detailing(
    'orçamento para o Marcelo Reis Jeep Compass 2023 lavagem detalhada higienização interna e polimento comercial',
    {
      client: 'Marcelo Reis',
      fields: { vehicle: 'Jeep Compass', year: '2023' },
      items: [
        ['Lavagem detalhada', 1, 0],
        ['Higienização interna', 1, 0],
        ['Polimento comercial', 1, 0],
      ],
    },
  ),
  detailing(
    'nota para a Juliana Prado Gol 2015 placa MNO1234 lavagem simples 60 reais cera de carnaúba 80 reais pagamento no pix',
    {
      client: 'Juliana Prado',
      fields: { vehicle: 'Gol', year: '2015', plate: 'MNO-1234', payment: 'No pix' },
      items: [
        ['Lavagem simples', 1, 6000],
        ['Cera de carnaúba', 1, 8000],
      ],
    },
  ),
  detailing(
    'orçamento pro Tiago Melo telefone 48 9 8812 3040 Onix Plus polimento comercial 450 reais polimento dos faróis 120 reais com 50 reais de desconto',
    {
      client: 'Tiago Melo',
      phone: '48988123040',
      fields: { vehicle: 'Onix Plus' },
      discount: 'R$ 50,00',
      items: [
        ['Polimento comercial', 1, 45000],
        ['Polimento dos faróis', 1, 12000],
      ],
    },
  ),
  detailing(
    'orçamento para Fernanda Lopes limpeza de 4 bancos a 40 reais cada higienização interna 280 reais observações cliente vai deixar o carro na sexta',
    {
      client: 'Fernanda Lopes',
      fields: { notes: 'Cliente vai deixar o carro na sexta' },
      items: [
        ['Limpeza de bancos', 4, 4000],
        ['Higienização interna', 1, 28000],
      ],
    },
  ),
  detailing(
    'orçamento para o seu Antônio T-Cross 2022 2023 vitrificação de pintura mil e duzentos reais garantia 1 ano',
    {
      client: 'Seu Antônio',
      fields: { vehicle: 'T-Cross', year: '2022/2023', warranty: '1 ano' },
      items: [['Vitrificação de pintura', 1, 120000]],
    },
  ),
  detailing('orçamento para Camila polimento comercial do Civic 450 reais', {
    client: 'Camila',
    fields: { vehicle: 'Civic' },
    items: [['Polimento comercial do Civic', 1, 45000]],
  }),
  {
    templateId: 'construction',
    speech:
      'orçamento para maria aparecida pintura de dois quartos mil e duzentos reais 35 metros quadrados de piso a 40 reais o metro endereço rua das palmeiras 45 bairro centro prazo 15 dias pagamento metade na entrada e metade no final',
    expected: {
      client: 'Maria Aparecida',
      fields: {
        address: 'Rua das palmeiras 45 bairro centro',
        deadline: '15 dias',
        payment: 'Metade na entrada e metade no final',
      },
      items: [
        ['Pintura de 2 quartos', 1, 120000],
        ['Piso', 35, 4000],
      ],
    },
  },
  {
    templateId: 'construction',
    speech:
      'nota para o Cláudio reboco da parede 600 reais 8 sacos de cimento a 38 e 50 cada mão de obra 900 reais',
    expected: {
      client: 'Cláudio',
      items: [
        ['Reboco da parede', 1, 60000],
        ['Cimento', 8, 3850],
        ['Mão de obra', 1, 90000],
      ],
    },
  },
  {
    templateId: 'electrical-plumbing',
    speech:
      'orçamento para o condomínio Solar instalação de 12 tomadas a 30 reais cada troca de disjuntor 80 reais garantia de seis meses',
    expected: {
      client: 'Condomínio Solar',
      fields: { warranty: '6 meses' },
      items: [
        ['Instalação de tomada', 12, 3000],
        ['Troca de disjuntor', 1, 8000],
      ],
    },
  },
  {
    templateId: 'electrical-plumbing',
    speech:
      'cliente Sônia Braga duas torneiras por 180 reais desentupimento 150 pagamento em dinheiro',
    expected: {
      client: 'Sônia Braga',
      fields: { payment: 'Em dinheiro' },
      items: [
        ['Torneiras', 2, 9000],
        ['Desentupimento', 1, 15000],
      ],
    },
  },
  {
    templateId: 'auto-repair',
    speech:
      'orçamento para o Wesley Palio 2012 troca de óleo 180 reais pastilha de freio 220 reais mão de obra 150 reais 90 dias de garantia',
    expected: {
      client: 'Wesley',
      fields: { vehicle: 'Palio 2012', warranty: '90 dias' },
      items: [
        ['Troca de óleo', 1, 18000],
        ['Pastilha de freio', 1, 22000],
        ['Mão de obra', 1, 15000],
      ],
    },
  },
  {
    templateId: 'repairs',
    speech:
      'orçamento para Lúcia aparelho máquina de lavar Brastemp defeito não centrifuga troca da bomba 190 reais visita técnica 60 reais',
    expected: {
      client: 'Lúcia',
      fields: { device: 'Máquina de lavar Brastemp', defect: 'Não centrifuga' },
      items: [
        ['Troca da bomba', 1, 19000],
        ['Visita técnica', 1, 6000],
      ],
    },
  },
  {
    templateId: 'food-events',
    speech:
      'orçamento para a Patrícia 300 salgados por 270 reais 100 docinhos a 1,50 cada bolo 180 reais data do evento 14 de fevereiro',
    expected: {
      client: 'Patrícia',
      fields: { eventDate: '14 de fevereiro' },
      items: [
        ['Salgados', 300, 90],
        ['Docinhos', 100, 150],
        ['Bolo', 1, 18000],
      ],
    },
  },
  {
    templateId: 'general',
    speech:
      'orçamento para Edson três diárias a 180 reais limpeza do terreno 400 reais prazo uma semana',
    expected: {
      client: 'Edson',
      fields: { deadline: 'Uma semana' },
      items: [
        ['Diária', 3, 18000],
        ['Limpeza do terreno', 1, 40000],
      ],
    },
  },

  // Second batch, written after the parser was tuned for the sentences above.
  detailing(
    'oi é um orçamento para o Leandro Costa o carro dele é um Chevrolet Tracker 2024 a placa é RTY 8 K 90 lavagem detalhada 150 reais acabamento de pneus 40 reais',
    {
      client: 'Leandro Costa',
      fields: { vehicle: 'Chevrolet Tracker', year: '2024', plate: 'RTY-8K90' },
      items: [
        ['Lavagem detalhada', 1, 15000],
        ['Acabamento de pneus', 1, 4000],
      ],
    },
  ),
  detailing(
    'orçamento para Simone Hyundai Creta branco 2020 vitrificação da pintura novecentos reais higienização dos bancos 200 reais validade 5 dias',
    {
      client: 'Simone',
      fields: { vehicle: 'Hyundai Creta branco', year: '2020', validity: '5 dias' },
      items: [
        ['Vitrificação de pintura', 1, 90000],
        ['Higienização dos bancos', 1, 20000],
      ],
    },
  ),
  detailing(
    'cliente Paulo Henrique Moraes celular 48 98123 4567 caminhonete Hilux placa BRA2E19 polimento técnico 800 reais vitrificação 1.500 reais total pagamento em 3 vezes no cartão',
    {
      client: 'Paulo Henrique Moraes',
      phone: '48981234567',
      fields: { vehicle: 'Hilux', plate: 'BRA-2E19', payment: 'Em 3 vezes no cartão' },
      items: [
        ['Polimento técnico', 1, 80000],
        ['Vitrificação de pintura', 1, 150000],
      ],
    },
  ),
  detailing(
    'orçamento pra Vanessa do Fiat Argo lavagem detalhada cem reais hidratação de couro duzentos e trinta reais',
    {
      client: 'Vanessa',
      fields: { vehicle: 'Fiat Argo' },
      items: [
        ['Lavagem detalhada', 1, 10000],
        ['Hidratação de couro', 1, 23000],
      ],
    },
  ),
  detailing(
    'orçamento para o Igor polimento comercial 450 reais desconto de vinte reais prazo um dia observação carro com risco na porta',
    {
      client: 'Igor',
      discount: 'R$ 20,00',
      fields: { deadline: 'Um dia', notes: 'Carro com risco na porta' },
      items: [['Polimento comercial', 1, 45000]],
    },
  ),
  {
    templateId: 'construction',
    speech:
      'orçamento para o Geraldo trocar o telhado 3 mil e 200 reais e pintar o muro 850 reais prazo de entrega 20 dias',
    expected: {
      client: 'Geraldo',
      fields: { deadline: '20 dias' },
      items: [
        ['Trocar o telhado', 1, 320000],
        ['Pintar o muro', 1, 85000],
      ],
    },
  },
  {
    templateId: 'electrical-plumbing',
    speech:
      'orçamento para Rosa Maria 15 metros de cano a 12 reais o metro e mais 2 registros de 45 reais cada um mão de obra 200 reais',
    expected: {
      client: 'Rosa Maria',
      items: [
        ['Cano', 15, 1200],
        ['Registros', 2, 4500],
        ['Mão de obra', 1, 20000],
      ],
    },
  },
  {
    templateId: 'general',
    speech: 'nota pro Ricardo quatro horas de serviço a 70 reais a hora e material 130 reais',
    expected: {
      client: 'Ricardo',
      items: [
        ['Serviço', 4, 7000],
        ['Material', 1, 13000],
      ],
    },
  },

  // Third batch: dictation with commas and full stops, small talk and phones said in pieces.
  detailing(
    'Bom dia. Orçamento para o Ricardo Alves. Telefone 48, 99651, 2030. Carro é um Fiat Toro 2021, placa QJK4F55. Lavagem detalhada, 150 reais. Higienização interna, 300 reais. Muito obrigado.',
    {
      client: 'Ricardo Alves',
      phone: '48996512030',
      fields: { vehicle: 'Fiat Toro', year: '2021', plate: 'QJK-4F55' },
      items: [
        ['Lavagem detalhada', 1, 15000],
        ['Higienização interna', 1, 30000],
      ],
    },
  ),
  detailing(
    'Cliente: Sandra. Telefone: 47 98844-1122. Veículo: Renegade preto. Serviços: polimento comercial R$ 500, vitrificação R$ 900. Pagamento no cartão em 2 vezes.',
    {
      client: 'Sandra',
      phone: '47988441122',
      fields: { vehicle: 'Renegade preto', payment: 'No cartão em 2 vezes' },
      items: [
        ['Polimento comercial', 1, 50000],
        ['Vitrificação de pintura', 1, 90000],
      ],
    },
  ),
  detailing(
    'Então, é para o Fábio. O telefone dele é 48 98400 1234. É um Polo branco 2020. Ele quer uma lavagem detalhada por 130 reais e um acabamento de pneus por 45 reais. É isso.',
    {
      client: 'Fábio',
      phone: '48984001234',
      fields: { vehicle: 'Polo branco', year: '2020' },
      items: [
        ['Lavagem detalhada', 1, 13000],
        ['Acabamento de pneus', 1, 4500],
      ],
    },
  ),
  detailing(
    'Orçamento para a Dona Lourdes, telefone 30251718, Uno 2012, lavagem detalhada 90 reais, desconto de 10 reais.',
    {
      client: 'Dona Lourdes',
      phone: '30251718',
      discount: 'R$ 10,00',
      fields: { vehicle: 'Uno', year: '2012' },
      items: [['Lavagem detalhada', 1, 9000]],
    },
  ),
  detailing(
    'Orçamento para Cristiano Ramos. Lavagem detalhada 120, polimento comercial 450, vitrificação de pintura 650. Telefone 48 99111 2233. Prazo de 4 dias.',
    {
      client: 'Cristiano Ramos',
      phone: '48991112233',
      fields: { deadline: '4 dias' },
      items: [
        ['Lavagem detalhada', 1, 12000],
        ['Polimento comercial', 1, 45000],
        ['Vitrificação de pintura', 1, 65000],
      ],
    },
  ),
  detailing(
    'Orçamento para Eduardo. Hilux 2023. Lavar por fora 80 reais. Limpar os bancos 200 reais. Aplicar cera 150 reais. Garantia de 3 meses.',
    {
      client: 'Eduardo',
      fields: { vehicle: 'Hilux', year: '2023', warranty: '3 meses' },
      items: [
        ['Lavar por fora', 1, 8000],
        ['Limpar os bancos', 1, 20000],
        ['Aplicar cera', 1, 15000],
      ],
    },
  ),
  detailing(
    'Orçamento para Bianca Moura, telefone quarenta e oito, nove nove sete dois um, zero três cinco oito, lavagem detalhada cento e quarenta reais.',
    {
      client: 'Bianca Moura',
      phone: '48997210358',
      items: [['Lavagem detalhada', 1, 14000]],
    },
  ),
  detailing(
    'Nota para o Seu Osvaldo. Placa MHG 2 5 8 1. Corsa 2008. Polimento comercial 380 reais. O pagamento vai ser em dinheiro.',
    {
      client: 'Seu Osvaldo',
      fields: { vehicle: 'Corsa', year: '2008', plate: 'MHG-2581', payment: 'Em dinheiro' },
      items: [['Polimento comercial', 1, 38000]],
    },
  ),
];
