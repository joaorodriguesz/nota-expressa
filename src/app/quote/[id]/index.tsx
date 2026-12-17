import { Redirect, useLocalSearchParams } from 'expo-router';

import { useQuote } from '@/features/quotes/quoteStore';
import { PreviewScreen } from '@/features/quotes/screens/PreviewScreen';

export default function PreviewRoute() {
  const { id, followUp } = useLocalSearchParams<{
    id: string;
    followUp?: 'send' | 'export';
  }>();
  const quote = useQuote(id);
  return quote ? <PreviewScreen quote={quote} followUp={followUp} /> : <Redirect href="/history" />;
}
