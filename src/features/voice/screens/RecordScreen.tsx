import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addQuoteFromSpeech, completeQuoteFromSpeech } from '@/features/quotes/quoteStore';
import type { Template } from '@/features/templates/domain/template';
import { colors, radius, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Notice } from '@/shared/ui/Notice';
import { BackButton } from '@/shared/ui/Screen';
import { Card } from '@/shared/ui/Card';
import { TextField } from '@/shared/ui/TextField';

import { getLocalModel, isModelInstalled } from '../ai/localModel';
import { hasDoubts, refineSpeech } from '../ai/refineSpeech';
import { HeardChecklist } from '../components/HeardChecklist';
import { MicButton } from '../components/MicButton';
import { readFinishCommand } from '../parser/finishCommand';
import { parseSpeech } from '../parser/parseSpeech';
import { useSpeechRecognition } from '../recognition/useSpeechRecognition';
import { vocabularyFor } from '../recognition/vocabulary';

/** Pause after "finalizar" that tells the command apart from "finalizar a pintura". */
const FINISH_DELAY_MS = 900;

interface RecordScreenProps {
  template: Template;
  /** When present, the speech completes this quote instead of creating a new one. */
  quoteId?: string;
}

export function RecordScreen({ template, quoteId }: RecordScreenProps) {
  const router = useRouter();
  const vocabulary = useMemo(() => vocabularyFor(template), [template]);
  const recognition = useSpeechRecognition(vocabulary);
  const [isTyping, setIsTyping] = useState(!recognition.isAvailable);
  const isFinishing = useRef(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [typedText, setTypedText] = useState('');
  const { startIfAllowed } = recognition;

  useEffect(() => {
    void getLocalModel();
    void startIfAllowed();
  }, [startIfAllowed]);

  const transcript = isTyping ? typedText : recognition.transcript;
  const speech = useMemo(
    () => parseSpeech(readFinishCommand(transcript).text, template),
    [transcript, template],
  );

  const finish = async (spoken: string) => {
    const { text } = readFinishCommand(spoken);
    if (!text.trim() || isFinishing.current) return;
    isFinishing.current = true;
    const parsed = parseSpeech(text, template);
    setIsThinking(isModelInstalled() && hasDoubts(parsed, template));
    const result = await refineSpeech(text, parsed, template, getLocalModel);
    if (quoteId) {
      await completeQuoteFromSpeech(quoteId, result, text);
      router.dismissTo({ pathname: '/quote/[id]', params: { id: quoteId } });
      return;
    }
    const quote = await addQuoteFromSpeech(template, result, text);
    router.replace({ pathname: '/quote/[id]', params: { id: quote.id } });
  };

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

  const keepLastWordsVisible = () => {
    if (recognition.transcript && !isTyping) scroll.current?.scrollToEnd({ animated: true });
  };

  const hasTranscript = transcript.trim() !== '';
  const status = isThinking
    ? 'A IA está montando o orçamento'
    : recognition.isListening
      ? 'Diga “finalizar” ou toque'
      : hasTranscript
        ? 'Toque para continuar falando'
        : 'Toque para falar';

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.topBar} edges={['top']}>
        <BackButton color={colors.onDark} />
      </SafeAreaView>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={keepLastWordsVisible}
      >
        <Card color={template.color} header={<AppText variant="heading">{template.name}</AppText>}>
          <HeardChecklist template={template} speech={speech} />
        </Card>
        {recognition.errorMessage && !isTyping && (
          <Notice tone="warning" icon="microphone-off">
            {recognition.errorMessage}
          </Notice>
        )}
        {!isTyping && (
          <View aria-live="polite" style={styles.transcript}>
            <AppText color={hasTranscript ? colors.ink : colors.inkSoft}>
              {hasTranscript ? transcript : `Diga assim: “${template.example}”`}
            </AppText>
          </View>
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
          <AppText variant="heading" align="center">
            {status}
          </AppText>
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
            <Button
              label="Prefiro digitar"
              icon="keyboard-outline"
              variant="secondary"
              onPress={() => void switchToTyping()}
              style={styles.wide}
            />
          )}
        </View>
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
  transcript: { padding: spacing.lg, borderRadius: radius.control, backgroundColor: colors.muted },
  typing: {
    padding: spacing.lg,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.paper,
  },
  wide: { alignSelf: 'stretch' },
});
