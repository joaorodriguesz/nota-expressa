import type { ExpoSpeechRecognitionModule as SpeechModule } from 'expo-speech-recognition';

type Module = typeof SpeechModule;

/**
 * The native module does not exist inside Expo Go. Loading it lazily lets the
 * app open anyway and fall back to the dictation of the phone's keyboard.
 */
function loadSpeechModule(): Module | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { ExpoSpeechRecognitionModule } = require('expo-speech-recognition') as {
      ExpoSpeechRecognitionModule: Module;
    };
    return ExpoSpeechRecognitionModule.isRecognitionAvailable()
      ? ExpoSpeechRecognitionModule
      : null;
  } catch {
    return null;
  }
}

export const speechModule = loadSpeechModule();
