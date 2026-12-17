import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addQuoteFromSpeech, completeQuoteFromSpeech } from '@/features/quotes/quoteStore';
import type { Template } from '@/features/templates/domain/template';
import { colors, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Notice } from '@/shared/ui/Notice';
import { BackButton } from '@/shared/ui/Screen';
import { Slip } from '@/shared/ui/Slip';
import { TextField } from '@/shared/ui/TextField';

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
  const [typedText, setTypedText] = useState('');
  const { startIfAllowed } = recognition;

  useEffect(() => {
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
    const result = parseSpeech(text, template);
    if (quoteId) {
      await completeQuoteFromSpeech(quoteId, result, text);
      router.dismissTo({ pathname: '/quote/[id]', params: { id: quoteId } });
      return;
    }
    const quote = await addQuoteFromSpeech(template, result, text);
    router.replace({ pathname: '/quote/[id]', params: { id: quote.id } });
  };

  const toggleMic = async () => {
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
  const status = recognition.isListening
    ? 'Diga “finalizar” ou toque'
    : hasTranscript
      ? 'Toque para continuar falando'
      : 'Toque para falar';

  return (
    <SafeAreaView style={styles.stage}>
      <BackButton color={colors.onDark} />
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={keepLastWordsVisible}
      >
        <Slip color={template.color} header={<AppText variant="heading">{template.name}</AppText>}>
          <HeardChecklist template={template} speech={speech} />
        </Slip>
        {recognition.errorMessage && !isTyping && (
          <Notice tone="warning" icon="microphone-off">
            {recognition.errorMessage}
          </Notice>
        )}
        {!isTyping && (
          <View aria-live="polite">
            <AppText color={hasTranscript ? colors.onDark : colors.onDarkSoft}>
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
          <AppText variant="heading" color={colors.onDark} align="center">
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
  stage: { flex: 1, backgroundColor: colors.stage },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  controls: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  typing: {
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.desk,
  },
  wide: { alignSelf: 'stretch' },
});
