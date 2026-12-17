import { useRouter } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Choice } from '@/shared/ui/Choice';
import { TextField } from '@/shared/ui/TextField';

import { searchQuotes, type HistoryFilter } from '../domain/history';
import { QuoteRow } from '../components/QuoteRow';
import { useQuotes } from '../quoteStore';

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'sent', label: 'Enviados' },
  { value: 'pending', label: 'Não enviados' },
];

export function HistoryScreen({ initialFilter = 'all' }: { initialFilter?: HistoryFilter }) {
  const router = useRouter();
  const quotes = useQuotes();
  const [filter, setFilter] = useState(initialFilter);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => searchQuotes(quotes, deferredQuery, filter),
    [quotes, deferredQuery, filter],
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={results}
        keyExtractor={(quote) => quote.id}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <AppText variant="title" role="heading">
              Histórico
            </AppText>
            {quotes.length > 0 && (
              <>
                <TextField
                  label="Procurar"
                  placeholder="Nome, telefone ou serviço"
                  value={query}
                  onChangeText={setQuery}
                />
                <Choice label="Mostrar" options={FILTERS} value={filter} onChange={setFilter} />
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          quotes.length === 0 ? (
            <View style={styles.empty}>
              <AppText>
                Os orçamentos que você fizer aparecem aqui, com o cliente, o dia e a hora do envio.
              </AppText>
              <Button
                label="Fazer o primeiro"
                icon="microphone"
                onPress={() => router.navigate('/')}
              />
            </View>
          ) : (
            <AppText>Nenhum orçamento encontrado. Tente outro nome ou toque em Todos.</AppText>
          )
        }
        renderItem={({ item }) => (
          <QuoteRow
            quote={item}
            onPress={() => router.push({ pathname: '/quote/[id]', params: { id: item.id } })}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.desk },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: { gap: spacing.lg, paddingBottom: spacing.sm },
  empty: { gap: spacing.lg },
});
