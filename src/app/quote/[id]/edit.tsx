import { Redirect, useLocalSearchParams } from 'expo-router';

import { useQuote } from '@/features/quotes/quoteStore';
import { EditScreen } from '@/features/quotes/screens/EditScreen';

export default function EditRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const quote = useQuote(id);
  return quote ? <EditScreen quote={quote} /> : <Redirect href="/history" />;
}
