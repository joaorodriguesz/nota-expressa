/** Errors that only mean "nobody spoke yet" and must not interrupt the user. */
const SILENCE_ERRORS = new Set(['no-speech', 'speech-timeout', 'aborted']);

const MESSAGES: Record<string, string> = {
  'not-allowed':
    'O microfone está bloqueado. Abra os ajustes do celular, entre em Orçamento Expresso e libere o microfone.',
  'service-not-allowed':
    'O reconhecimento de voz está desligado neste celular. Você pode digitar o orçamento.',
  network: 'Sem internet para entender a voz. Confira a conexão e toque para falar de novo.',
  'audio-capture':
    'O microfone está em uso por outro aplicativo. Feche-o e toque para falar de novo.',
  'language-not-supported':
    'Este celular não tem o português instalado para voz. Você pode digitar o orçamento.',
};

export const isSilence = (code: string): boolean => SILENCE_ERRORS.has(code);

export const describeSpeechError = (code: string): string =>
  MESSAGES[code] ?? 'Não deu para ouvir. Toque para falar de novo ou digite o orçamento.';
