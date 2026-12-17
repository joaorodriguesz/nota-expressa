import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Linking, Platform } from 'react-native';

import type { Profile } from '@/features/profile/profileStore';
import type { Quote } from '@/features/quotes/domain/quote';
import { toWhatsAppNumber } from '@/shared/utils/phone';

import { printInBrowser } from './printInBrowser';
import { buildQuoteHtml } from './quoteHtml';
import { buildQuoteMessage } from './quoteMessage';

const PDF_TYPE = 'application/pdf';

/** Without a valid number, WhatsApp opens its own contact list. */
export function buildWhatsAppUrl(quote: Quote, profile: Profile): string {
  const number = toWhatsAppNumber(quote.clientPhone, profile.phone) ?? '';
  return `https://wa.me/${number}?text=${encodeURIComponent(buildQuoteMessage(quote, profile))}`;
}

export async function openInWhatsApp(quote: Quote, profile: Profile): Promise<void> {
  await Linking.openURL(buildWhatsAppUrl(quote, profile));
}

/** The client sees this name in the conversation: "Orcamento-Joao-Silva-7F3A9C.pdf". */
export function pdfFileName(quote: Pick<Quote, 'clientName' | 'code'>): string {
  const client = quote.clientName
    .normalize('NFD')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return `${['Orcamento', client, quote.code].filter(Boolean).join('-')}.pdf`;
}

async function createPdf(quote: Quote, profile: Profile): Promise<File> {
  const { uri } = await Print.printToFileAsync({ html: buildQuoteHtml(quote, profile) });
  const pdf = new File(Paths.cache, pdfFileName(quote));
  await new File(uri).move(pdf, { overwrite: true });
  return pdf;
}

/** Opens the system share sheet with the PDF, where WhatsApp is one of the options. */
export async function sharePdf(quote: Quote, profile: Profile): Promise<void> {
  if (Platform.OS === 'web') {
    await printInBrowser(buildQuoteHtml(quote, profile));
    return;
  }
  const pdf = await createPdf(quote, profile);
  await Sharing.shareAsync(pdf.uri, {
    mimeType: PDF_TYPE,
    UTI: 'com.adobe.pdf',
    dialogTitle: `Enviar orçamento nº ${quote.code}`,
  });
}

/**
 * Saves the PDF on the phone. Android asks for a folder; on iOS the share sheet
 * is the system's own way of saving to Files.
 */
export async function exportPdf(quote: Quote, profile: Profile): Promise<void> {
  if (Platform.OS !== 'android') {
    await sharePdf(quote, profile);
    return;
  }
  const pdf = await createPdf(quote, profile);
  const folder = await Directory.pickDirectoryAsync();
  folder.createFile(pdf.name, PDF_TYPE).write(await pdf.bytes());
}
