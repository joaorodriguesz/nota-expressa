import { Redirect, useLocalSearchParams } from 'expo-router';

import { useQuote } from '@/features/quotes/quoteStore';
import { PreviewScreen } from '@/features/quotes/screens/PreviewScreen';

export default function PreviewRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const quote = useQuote(id);
  return quote ? <PreviewScreen quote={quote} /> : <Redirect href="/history" />;
}
