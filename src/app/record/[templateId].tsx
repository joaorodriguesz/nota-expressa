import { Redirect, useLocalSearchParams } from 'expo-router';

import { templateFromQuote } from '@/features/quotes/domain/quoteFactory';
import { useQuote } from '@/features/quotes/quoteStore';
import { useTemplate } from '@/features/templates/templateStore';
import { RecordScreen } from '@/features/voice/screens/RecordScreen';

export default function RecordRoute() {
  const { templateId, quoteId } = useLocalSearchParams<{ templateId: string; quoteId?: string }>();
  const savedTemplate = useTemplate(templateId);
  const quote = useQuote(quoteId);
  // The template may have been deleted after the quote was made.
  const template = savedTemplate ?? (quote && templateFromQuote(quote));
  if (!template) return <Redirect href="/" />;
  return <RecordScreen template={template} quoteId={quoteId} />;
}
