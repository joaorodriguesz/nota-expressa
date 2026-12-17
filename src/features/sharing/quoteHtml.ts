import type { Profile } from '@/features/profile/profileStore';
import {
  describeQuantity,
  discountAmount,
  itemTotal,
  quoteTotal,
  subtotal,
} from '@/features/quotes/domain/calculations';
import type { Quote, QuoteItem } from '@/features/quotes/domain/quote';
import type { FieldSection } from '@/features/templates/domain/template';
import { themeColors } from '@/shared/theme/theme';
import { lighten } from '@/shared/utils/color';
import { formatDocument } from '@/shared/utils/document';
import { formatDate } from '@/shared/utils/date';
import { formatMoney } from '@/shared/utils/money';
import { formatPhone } from '@/shared/utils/phone';
import { escapeHtml } from '@/shared/utils/text';

const styles = (brand: string) => `
  @page { size: A4; margin: 14mm }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact }
  body { margin: 0; font: 13px/1.45 Helvetica, Roboto, Arial, sans-serif; color: #2B2533; background: #FFF }
  h1, h2, h3, p { margin: 0 }
  header { display: flex; justify-content: space-between; gap: 24px; padding: 0 10px 16px; border-bottom: 3px solid ${brand} }
  header h1 { font-size: 26px; line-height: 1.15; color: ${brand}; text-transform: uppercase }
  header .info { text-align: right; white-space: nowrap }
  .muted { color: #69626F }
  h2 { margin: 20px 10px 12px; font-size: 24px; color: ${brand} }
  h3 { margin: 18px 10px 8px; font-size: 14px; color: ${brand} }
  .grid { display: flex; flex-wrap: wrap; border: 1px solid ${lighten(brand, 0.75)}; border-width: 1px 0 0 1px }
  .cell { flex: 1 0 33.33%; padding: 10px 16px; border: 1px solid ${lighten(brand, 0.75)}; border-width: 0 1px 1px 0; page-break-inside: avoid }
  .conditions .cell { flex-basis: 50% }
  .cell strong { display: block }
  table { width: 100%; border-collapse: collapse }
  th { padding: 10px 12px; text-align: left; color: #FFF; background: ${brand} }
  td { padding: 11px 12px; border: 1px solid ${lighten(brand, 0.75)}; vertical-align: top }
  tr { page-break-inside: avoid }
  .money { white-space: nowrap; font-weight: 700 }
  .sums { margin: 14px 12px 8px auto; width: 300px }
  .sums p { display: flex; justify-content: space-between; padding: 3px 0 }
  .total { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; color: ${brand}; background: ${lighten(brand, 0.88)}; border: 1px solid ${lighten(brand, 0.6)}; font-weight: 700; page-break-inside: avoid }
  .total span:last-child { font-size: 27px }
  footer { margin-top: 12px; padding: 12px; text-align: center; border-top: 2px solid ${brand}; page-break-inside: avoid }
`;

const cell = (label: string, value: string) =>
  value.trim()
    ? `<div class="cell"><strong>${escapeHtml(label)}</strong>${escapeHtml(value).replace(/\n/g, '<br />')}</div>`
    : '';

const fieldCells = (quote: Quote, section: FieldSection) =>
  quote.fields
    .filter((field) => field.section === section)
    .map((field) => cell(field.label, field.value))
    .join('');

const itemRow = (item: QuoteItem) => `<tr>
  <td><strong>${escapeHtml(item.name)}</strong></td>
  <td>${escapeHtml(item.details)}</td>
  <td>${escapeHtml(describeQuantity(item))}${item.quantity === 1 ? '' : ` x ${formatMoney(item.unitPrice)}`}</td>
  <td class="money">${formatMoney(itemTotal(item))}</td>
</tr>`;

function discountRows(quote: Quote): string {
  const discount = discountAmount(quote.items, quote.discount);
  if (discount === 0) return '';
  const percent =
    quote.discount?.kind === 'percent'
      ? ` (${String(quote.discount.percent).replace('.', ',')}%)`
      : '';
  return `<div class="sums">
    <p><span>Subtotal</span><span class="money">${formatMoney(subtotal(quote.items))}</span></p>
    <p><span>Desconto${percent}</span><span class="money">- ${formatMoney(discount)}</span></p>
  </div>`;
}

/** Self-contained A4 page that becomes the PDF. */
export function buildQuoteHtml(quote: Quote, profile: Profile): string {
  const document = formatDocument(profile.document);
  const company = [document && `CNPJ/CPF: ${document}`, formatPhone(profile.phone)].filter(Boolean);
  const headerLines = quote.fields
    .filter((field) => field.section === 'header' && field.value.trim())
    .map((field) => `<p class="muted">${escapeHtml(field.label)}: ${escapeHtml(field.value)}</p>`)
    .join('');
  const conditions = cell('Chave Pix', profile.pixKey) + fieldCells(quote, 'conditions');

  const footer = [profile.businessName, ...company].filter(Boolean).join(' • ');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Orçamento ${quote.code}</title>
  <style>${styles(themeColors[quote.color].strong)}</style>
</head>
<body>
  <header>
    <div>
      <h1>${escapeHtml(profile.businessName || 'Orçamento')}</h1>
      ${company.map((line) => `<p class="muted">${escapeHtml(line)}</p>`).join('')}
    </div>
    <div class="info">
      <strong>Orçamento nº ${quote.code}</strong>
      <p class="muted">Emissão: ${formatDate(quote.createdAt)}</p>
      ${headerLines}
    </div>
  </header>
  <h2>Orçamento de serviços</h2>
  <h3>Dados do cliente</h3>
  <div class="grid">
    ${cell('Cliente', quote.clientName)}${cell('Telefone', formatPhone(quote.clientPhone))}${cell('Data', formatDate(quote.createdAt))}${fieldCells(quote, 'details')}
  </div>
  <h3>Serviços</h3>
  <table>
    <thead><tr><th>Serviço</th><th>Descrição</th><th>Qtd.</th><th>Valor</th></tr></thead>
    <tbody>${quote.items.map(itemRow).join('')}</tbody>
  </table>
  ${discountRows(quote) || '<div style="height: 14px"></div>'}
  <div class="total"><span>Valor total do orçamento</span><span>${formatMoney(quoteTotal(quote))}</span></div>
  ${conditions ? `<h3>Condições e informações</h3><div class="grid conditions">${conditions}</div>` : ''}
  ${footer ? `<footer class="muted">${escapeHtml(footer)}</footer>` : ''}
</body>
</html>`;
}
