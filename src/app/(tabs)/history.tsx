import { useLocalSearchParams } from 'expo-router';

import { HistoryScreen } from '@/features/quotes/screens/HistoryScreen';

export default function HistoryRoute() {
  const { filter } = useLocalSearchParams<{ filter?: string }>();
  const initialFilter = filter === 'pending' ? 'pending' : 'all';
  return <HistoryScreen key={initialFilter} initialFilter={initialFilter} />;
}
