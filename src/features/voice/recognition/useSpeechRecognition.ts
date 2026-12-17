import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { collapseSpaces } from '@/shared/utils/text';

import { pickBestTranscript } from './pickBestTranscript';
import { describeSpeechError, isSilence } from './speechErrors';
import { speechModule } from './speechModule';

const LANGUAGE = 'pt-BR';
const MAX_ALTERNATIVES = 5;
const FIRST_ANDROID_WITH_CONTINUOUS = 33;
/** Stops a broken recognizer from restarting forever. */
const MAX_EMPTY_RESTARTS = 5;

const supportsContinuous =
  Platform.OS !== 'android' || Number(Platform.Version) >= FIRST_ANDROID_WITH_CONTINUOUS;

const join = (...parts: string[]) => collapseSpaces(parts.join(' '));

export interface SpeechRecognition {
  isAvailable: boolean;
  isListening: boolean;
  transcript: string;
  errorMessage: string | null;
  /** Input volume from 0 to 1. */
  volume: number;
  /** Starts right away only if the microphone was already allowed, so no prompt pops up unasked. */
  startIfAllowed(): Promise<void>;
  start(): Promise<void>;
  /** Adds words as if they had been said, for buttons that do the same as a voice command. */
  insert(words: string): void;
  /** Stops listening and resolves with everything that was said. */
  stop(): Promise<string>;
}

/**
 * Keeps listening until the user says they are done. Phones end recognition on
 * their own after a short silence, so it restarts and stitches the pieces.
 */
export function useSpeechRecognition(vocabulary: string[]): SpeechRecognition {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);

  const confirmed = useRef('');
  const interim = useRef('');
  /** Inserted while a phrase was still being recognized, so it has to wait its turn. */
  const inserted = useRef('');
  const wantsToListen = useRef(false);
  const emptyRestarts = useRef(0);
  const onEnded = useRef<(() => void) | null>(null);

  const options = useMemo(
    () => ({
      lang: LANGUAGE,
      interimResults: true,
      continuous: supportsContinuous,
      maxAlternatives: MAX_ALTERNATIVES,
      addsPunctuation: Platform.OS === 'ios',
      contextualStrings: vocabulary,
      iosTaskHint: 'dictation' as const,
      volumeChangeEventOptions: { enabled: true, intervalMillis: 120 },
    }),
    [vocabulary],
  );
  const latestOptions = useRef(options);
  useEffect(() => {
    latestOptions.current = options;
  }, [options]);

  useEffect(() => {
    if (!speechModule) return;
    const native = speechModule;

    const confirm = (text: string) => {
      confirmed.current = join(confirmed.current, text, inserted.current);
      interim.current = '';
      inserted.current = '';
    };

    const subscriptions = [
      native.addListener('result', (event) => {
        const text = event.isFinal
          ? pickBestTranscript(event.results, latestOptions.current.contextualStrings)
          : (event.results[0]?.transcript ?? '');
        if (event.isFinal) {
          confirm(text);
        } else {
          interim.current = text;
        }
        if (text) emptyRestarts.current = 0;
        setTranscript(join(confirmed.current, interim.current, inserted.current));
      }),
      native.addListener('volumechange', (event) => {
        setVolume(Math.min(Math.max(event.value, 0) / 10, 1));
      }),
      native.addListener('error', (event) => {
        if (isSilence(event.error)) return;
        wantsToListen.current = false;
        setErrorMessage(describeSpeechError(event.error));
      }),
      native.addListener('end', () => {
        confirm(interim.current);
        emptyRestarts.current += 1;
        if (wantsToListen.current && emptyRestarts.current <= MAX_EMPTY_RESTARTS) {
          native.start(latestOptions.current);
          return;
        }
        wantsToListen.current = false;
        setIsListening(false);
        setVolume(0);
        onEnded.current?.();
        onEnded.current = null;
      }),
    ];

    return () => {
      wantsToListen.current = false;
      subscriptions.forEach((subscription) => subscription.remove());
      native.abort();
    };
  }, []);

  const start = useCallback(async () => {
    if (!speechModule || wantsToListen.current) return;
    setErrorMessage(null);
    const permission = await speechModule.requestPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage(describeSpeechError('not-allowed'));
      return;
    }
    wantsToListen.current = true;
    emptyRestarts.current = 0;
    setIsListening(true);
    speechModule.start(latestOptions.current);
  }, []);

  const startIfAllowed = useCallback(async () => {
    const permission = await speechModule?.getPermissionsAsync();
    if (permission?.granted) await start();
  }, [start]);

  const insert = useCallback((words: string) => {
    inserted.current = join(inserted.current, words);
    if (!interim.current) {
      confirmed.current = join(confirmed.current, inserted.current);
      inserted.current = '';
    }
    setTranscript(join(confirmed.current, interim.current, inserted.current));
  }, []);

  const stop = useCallback(async () => {
    const fullTranscript = () => join(confirmed.current, interim.current, inserted.current);
    if (!speechModule || !wantsToListen.current) return fullTranscript();
    wantsToListen.current = false;
    // The last words only arrive after stop(), so wait for the recognizer, but not forever.
    await new Promise<void>((resolve) => {
      onEnded.current = resolve;
      setTimeout(resolve, 2500);
      speechModule?.stop();
    });
    return fullTranscript();
  }, []);

  return {
    isAvailable: speechModule !== null,
    isListening,
    transcript,
    errorMessage,
    volume,
    startIfAllowed,
    start,
    insert,
    stop,
  };
}
