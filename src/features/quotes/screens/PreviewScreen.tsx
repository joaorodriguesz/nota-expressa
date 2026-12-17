import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useProfile } from '@/features/profile/profileStore';
import { openInWhatsApp, sharePdf } from '@/features/sharing/shareQuote';
import { useDisplay } from '@/shared/theme/display';
import { spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet';
import { Notice } from '@/shared/ui/Notice';
import { Screen } from '@/shared/ui/Screen';

import { DeliveryList } from '../components/DeliveryList';
import { QuotePaper } from '../components/QuotePaper';
import type { DeliveryChannel, Quote } from '../domain/quote';
import { isSent } from '../domain/history';
import { recordDelivery } from '../quoteStore';

interface Attempt {
  channel: DeliveryChannel;
  startedAt: Date;
}

/** Shows the finished quote and asks the only question left: change something or send it. */
export function PreviewScreen({ quote }: { quote: Quote }) {
  const router = useRouter();
  const profile = useProfile();
  const { isLarge } = useDisplay();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const toCheck = quote.items.filter((item) => item.issue).length;
  const recipient = quote.clientName || 'o cliente';

  const edit = () => router.push({ pathname: '/quote/[id]/edit', params: { id: quote.id } });

  const send = async (channel: DeliveryChannel) => {
    const startedAt = new Date();
    setHasFailed(false);
    setIsBusy(true);
    try {
      await (channel === 'pdf' ? sharePdf(quote, profile) : openInWhatsApp(quote, profile));
      // Phones never tell whether the message was really sent, so the user confirms it.
      setAttempt({ channel, startedAt });
    } catch {
      setHasFailed(true);
    } finally {
      setIsBusy(false);
    }
  };

  const confirmSent = () => {
    if (attempt) void recordDelivery(quote.id, attempt.channel, attempt.startedAt);
    setAttempt(null);
    setJustSent(true);
  };

  const title = justSent ? 'Orçamento enviado' : isSent(quote) ? 'Orçamento' : 'Quer mudar algo?';

  return (
    <Screen
      showBack
      title={title}
      footer={
        justSent ? (
          <Button
            label="Fazer outro orçamento"
            icon="microphone"
            onPress={() => router.dismissTo('/')}
          />
        ) : (
          <View style={[styles.actions, isLarge && styles.stacked]}>
            <Button label="Mudar algo" icon="pencil" variant="secondary" onPress={edit} />
            <Button
              label="Enviar PDF"
              icon="whatsapp"
              disabled={isBusy || quote.items.length === 0}
              onPress={() => void send('pdf')}
              style={!isLarge && styles.main}
            />
          </View>
        )
      }
    >
      {justSent && (
        <Notice tone="success" icon="check-circle">
          Guardado no histórico.
        </Notice>
      )}
      {hasFailed && (
        <Notice tone="warning" icon="alert-circle-outline">
          Não deu para abrir o envio. Confira se o WhatsApp está instalado e tente de novo.
        </Notice>
      )}
      {quote.items.length === 0 ? (
        <Notice tone="warning" icon="alert-circle-outline" onPress={edit}>
          Não entendi nenhum serviço. Toque para falar de novo ou escrever.
        </Notice>
      ) : (
        toCheck > 0 && (
          <Notice tone="warning" icon="alert-circle-outline" onPress={edit}>
            {toCheck === 1
              ? 'Confira o preço de 1 serviço'
              : `Confira o preço de ${toCheck} serviços`}
          </Notice>
        )
      )}

      <QuotePaper quote={quote} profile={profile} />

      {quote.items.length > 0 && (
        <Button
          label="Enviar só como mensagem"
          icon="message-text-outline"
          variant="quiet"
          disabled={isBusy}
          onPress={() => void send('whatsapp-message')}
        />
      )}

      {isSent(quote) && (
        <>
          <AppText variant="heading">Já enviado</AppText>
          <DeliveryList deliveries={quote.deliveries} />
        </>
      )}

      {attempt && (
        <ConfirmSheet
          title="Você enviou o orçamento?"
          message={`Se enviou para ${recipient}, eu guardo no histórico com o dia e a hora.`}
          confirmLabel="Sim, enviei"
          confirmIcon="check-bold"
          cancelLabel="Ainda não"
          onConfirm={confirmSent}
          onCancel={() => setAttempt(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  stacked: { flexDirection: 'column-reverse' },
  main: { flex: 1 },
});
