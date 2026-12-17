import type { Profile } from '@/features/profile/profileStore';
import type { Quote } from '@/features/quotes/domain/quote';

import { buildQuoteHtml } from '../quoteHtml';
import { buildQuoteMessage } from '../quoteMessage';
import { buildWhatsAppUrl, pdfFileName } from '../shareQuote';

const profile: Profile = {
  businessName: 'Brilho & Cia',
  document: '12345678000190',
  pixKey: 'pix@brilho.com',
  phone: '48988887777',
  hasOnboarded: true,
};
const quote: Quote = {
  id: '7f3a9c00-0000-4000-8000-000000000000',
  code: '7F3A9C',
  templateId: 'auto-detailing',
  templateName: 'Estética automotiva',
  color: 'violet',
  createdAt: new Date(2026, 11, 17, 12).toISOString(),
  updatedAt: new Date(2026, 11, 17, 12).toISOString(),
  clientName: 'João <b>',
  clientPhone: '999991234',
  items: [
    { id: '1', name: 'Lavagem', details: '', quantity: 1, unit: '', unitPrice: 12000 },
    { id: '2', name: 'Bancos', details: '', quantity: 4, unit: '', unitPrice: 4000 },
  ],
  discount: { kind: 'percent', percent: 10 },
  fields: [
    { id: 'payment', label: 'Pagamento', section: 'conditions', value: 'Pix' },
    { id: 'notes', label: 'Observações', section: 'conditions', value: ' ' },
  ],
  transcript: '',
  deliveries: [],
};

it('writes the WhatsApp message', () => {
  expect(buildQuoteMessage(quote, profile)).toBe(
    [
      '*Orçamento nº 7F3A9C*\nData: 17/12/2026\nCliente: João <b>',
      '• Lavagem: R$ 120,00\n• Bancos: R$ 160,00\n   4 x R$ 40,00',
      'Desconto: R$ 28,00\n*Total: R$ 252,00*',
      '*Chave Pix:* pix@brilho.com\n*Pagamento:* Pix',
      'Brilho & Cia\n12.345.678/0001-90\n(48) 98888-7777',
    ].join('\n\n'),
  );
});

it('opens the conversation of the client, completing the area code', () => {
  expect(buildWhatsAppUrl(quote, profile)).toMatch(/^https:\/\/wa\.me\/5548999991234\?text=/);
});

it('lets the user pick a contact when there is no phone', () => {
  expect(buildWhatsAppUrl({ ...quote, clientPhone: '' }, profile)).toMatch(
    /^https:\/\/wa\.me\/\?text=/,
  );
});

describe('buildQuoteHtml', () => {
  const html = buildQuoteHtml(quote, profile);

  it('escapes what the user typed', () => {
    expect(html).toContain('João &lt;b&gt;');
    expect(html).toContain('Brilho &amp; Cia');
  });

  it('uses the color of the template on a white page', () => {
    expect(html).toContain('#5A2D78');
    expect(html).toContain('background: #FFF');
  });

  it('shows the company details', () => {
    expect(html).toContain('12.345.678/0001-90');
    expect(html).toContain('pix@brilho.com');
  });

  it('hides empty fields', () => expect(html).not.toContain('Observações'));
});

it('names the PDF after the client', () => {
  expect(pdfFileName({ clientName: 'João da Silva', code: '7F3A9C' })).toBe(
    'Orcamento-Joao-da-Silva-7F3A9C.pdf',
  );
});
