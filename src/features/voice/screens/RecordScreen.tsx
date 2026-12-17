import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Quote } from '@/features/quotes/domain/quote';
import { speechFromQuote } from '@/features/quotes/domain/quoteFactory';
import {
  addQuoteFromSpeech,
  changeQuoteFromSpeech,
  deleteQuote,
} from '@/features/quotes/quoteStore';
import type { Template } from '@/features/templates/domain/template';
import { colors, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Notice } from '@/shared/ui/Notice';
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet';
import { BackButton } from '@/shared/ui/Screen';
import { Card } from '@/shared/ui/Card';
import { TextField } from '@/shared/ui/TextField';

import { getLocalModel, isModelInstalled } from '../ai/localModel';
import { hasDoubts, refineSpeech } from '../ai/refineSpeech';
import { MicButton } from '../components/MicButton';
import { StepList } from '../components/StepList';
import { readEraseRequest } from '../parser/eraseCommand';
import { readFinishCommand } from '../parser/finishCommand';
import { interpretSpeech } from '../parser/interpretSpeech';
import { stepsFor } from '../parser/steps';
import { useSpeechRecognition } from '../recognition/useSpeechRecognition';
import { vocabularyFor } from '../recognition/vocabulary';

/** Pause after "finalizar" that tells the command apart from "finalizar a pintura". */
const FINISH_DELAY_MS = 900;

const VISIBLE_CHARACTERS = 90;

/** The end of the speech is what the user wants to check while talking. */
const lastWords = (transcript: string): string =>
  transcript.length > VISIBLE_CHARACTERS
    ? `… ${transcript.slice(-VISIBLE_CHARACTERS).replace(/^\S*\s/, '')}`
    : transcript;

interface RecordScreenProps {
  template: Template;
  /** When present, the speech changes this quote instead of creating a new one. */
  quote?: Quote;
}

export function RecordScreen({ template, quote }: RecordScreenProps) {
  const router = useRouter();
  const vocabulary = useMemo(() => vocabularyFor(template), [template]);
  const recognition = useSpeechRecognition(vocabulary);
  const [isTyping, setIsTyping] = useState(!recognition.isAvailable);
  const isFinishing = useRef(false);
  const [isThinking, setIsThinking] = useState(false);
  const [typedText, setTypedText] = useState('');
  const { startIfAllowed } = recognition;

  useEffect(() => {
    void getLocalModel();
    void startIfAllowed();
  }, [startIfAllowed]);

  const transcript = isTyping ? typedText : recognition.transcript;
  const steps = useMemo(() => stepsFor(template), [template]);
  const [baseline] = useState(() => (quote ? speechFromQuote(quote) : undefined));
  const eraseRequest = quote ? readEraseRequest(transcript) : null;
  const said = eraseRequest?.text ?? transcript;
  const { speech, currentStepId } = useMemo(
    () => interpretSpeech(readFinishCommand(said).text, template, baseline),
    [said, template, baseline],
  );
  const currentStep = steps.find((step) => step.id === currentStepId);

  const finish = async (spoken: string) => {
    const { text, followUp } = readFinishCommand(spoken);
    if (isFinishing.current) return;
    if (quote) {
      isFinishing.current = true;
      // Erasing needs a yes. Without it, the quote stays as it was.
      const said = readEraseRequest(text)?.text ?? text;
      if (said.trim()) {
        const changed = interpretSpeech(said, template, baseline).speech;
        await changeQuoteFromSpeech(quote.id, changed, said);
      }
      router.dismissTo({ pathname: '/quote/[id]', params: { id: quote.id, followUp } });
      return;
    }
    const { speech: parsed, isCommanded } = interpretSpeech(text, template);
    const isEmpty = !parsed.clientName && !parsed.clientPhone && parsed.items.length === 0;
    if (!text.trim() || (isCommanded && isEmpty)) return;
    isFinishing.current = true;
    setIsThinking(isModelInstalled() && hasDoubts(parsed, template));
    const result = await refineSpeech(text, parsed, template, getLocalModel);
    const { id } = await addQuoteFromSpeech(template, result, text);
    router.replace({ pathname: '/quote/[id]', params: { id, followUp } });
  };

  const erase = () => {
    if (!quote || isFinishing.current) return;
    isFinishing.current = true;
    void recognition.stop();
    router.dismissTo('/');
    void deleteQuote(quote.id);
  };
  const eraseByVoice = useEffectEvent(erase);

  useEffect(() => {
    if (eraseRequest?.answer === 'yes') eraseByVoice();
  }, [eraseRequest?.answer]);

  const toggleMic = async () => {
    if (isFinishing.current) return;
    if (recognition.isListening) await finish(await recognition.stop());
    else await recognition.start();
  };

  const finishByVoice = useEffectEvent(async () => finish(await recognition.stop()));

  useEffect(() => {
    if (!recognition.isListening || !readFinishCommand(recognition.transcript).isFinished) return;
    const timer = setTimeout(() => void finishByVoice(), FINISH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [recognition.isListening, recognition.transcript]);

  const switchToTyping = async () => {
    setTypedText(await recognition.stop());
    setIsTyping(true);
  };

  const say = (command: string) => {
    if (isTyping) setTypedText((text) => `${text.trim()} ${command} `);
    else recognition.insert(command);
  };

  const hasTranscript = transcript.trim() !== '';
  const title = isThinking
    ? 'A IA está montando o orçamento'
    : recognition.isListening
      ? quote && !hasTranscript
        ? 'O que quer mudar?'
        : (currentStep?.question ?? 'Pode falar')
      : hasTranscript
        ? 'Toque para continuar falando'
        : 'Toque para falar';
  const hint = quote
    ? 'Diga “serviço 1, valor 100”, “apagar serviço 2” ou “mudar telefone”. No fim, “finalizar”.'
    : currentStep?.kind === 'services'
      ? 'Diga “serviço 1”, o nome e o preço. Depois “serviço 2”.'
      : currentStep === steps[steps.length - 1]
        ? 'Diga “finalizar” para ver o orçamento.'
        : 'Diga “próximo” para continuar ou “finalizar”.';

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.topBar} edges={['top']}>
        <BackButton color={colors.onDark} />
      </SafeAreaView>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card color={template.color} header={<AppText variant="heading">{template.name}</AppText>}>
          <StepList
            steps={steps}
            currentStepId={currentStepId}
            speech={speech}
            template={template}
            onSelect={(step) => say(step.label)}
          />
        </Card>
        {recognition.errorMessage && !isTyping && (
          <Notice tone="warning" icon="microphone-off">
            {recognition.errorMessage}
          </Notice>
        )}
        {!isTyping && hasTranscript && (
          <AppText variant="small" color={colors.inkSoft} numberOfLines={2} ellipsizeMode="head">
            {lastWords(transcript)}
          </AppText>
        )}
      </ScrollView>

      {isTyping ? (
        <View style={styles.typing}>
          <TextField
            label="Escreva ou use o microfone do teclado"
            multiline
            value={typedText}
            onChangeText={setTypedText}
            placeholder={template.example}
          />
          <Button
            label="Gerar orçamento"
            icon="check-bold"
            disabled={!hasTranscript}
            onPress={() => void finish(typedText)}
          />
          {recognition.isAvailable && (
            <Button
              label="Voltar a falar"
              icon="microphone"
              variant="quiet"
              onPress={() => setIsTyping(false)}
            />
          )}
        </View>
      ) : (
        <View style={styles.controls}>
          <View aria-live="polite">
            <AppText variant="heading" align="center">
              {title}
            </AppText>
            {!isThinking && (
              <AppText variant="small" color={colors.inkSoft} align="center">
                {hint}
              </AppText>
            )}
          </View>
          <MicButton
            isListening={recognition.isListening}
            volume={recognition.volume}
            onPress={() => void toggleMic()}
          />
          {hasTranscript && !recognition.isListening ? (
            <Button
              label="Gerar orçamento"
              icon="check-bold"
              disabled={isThinking}
              onPress={() => void finish(transcript)}
              style={styles.wide}
            />
          ) : (
            <View style={styles.actions}>
              <Button
                label="Digitar"
                icon="keyboard-outline"
                variant="secondary"
                onPress={() => void switchToTyping()}
                style={styles.action}
              />
              <Button
                label="Próximo"
                icon="arrow-right"
                variant="secondary"
                disabled={!recognition.isListening}
                onPress={() => say('próximo')}
                style={styles.action}
              />
            </View>
          )}
        </View>
      )}
      {eraseRequest?.answer === 'waiting' && (
        <ConfirmSheet
          title="Apagar este orçamento?"
          message="Diga “sim” ou “não”. Depois de apagar, não dá para voltar atrás."
          confirmLabel="Sim, apagar"
          confirmIcon="trash-can-outline"
          cancelLabel="Não apagar"
          onConfirm={erase}
          onCancel={() => say('não')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.desk },
  topBar: { backgroundColor: colors.stage },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
  controls: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  actions: { alignSelf: 'stretch', flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  typing: {
    padding: spacing.lg,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.paper,
  },
  wide: { alignSelf: 'stretch' },
});
