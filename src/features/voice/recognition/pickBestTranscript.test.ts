import { pickBestTranscript } from './pickBestTranscript';

const vocabulary = ['Vitrificação de pintura', 'Higienização interna'];
const guess = (transcript: string) => ({ transcript, confidence: 0 });

describe('pickBestTranscript', () => {
  it('prefers the guess that contains a known service', () => {
    const guesses = [
      guess('verificação da pintura 650 reais'),
      guess('vitrificação da pintura 650 reais'),
    ];
    expect(pickBestTranscript(guesses, vocabulary)).toBe('vitrificação da pintura 650 reais');
  });

  it('keeps the first guess when none is clearly better', () => {
    const guesses = [guess('lavagem do carro 80 reais'), guess('lavagem de carro 80 reais')];
    expect(pickBestTranscript(guesses, vocabulary)).toBe('lavagem do carro 80 reais');
  });

  it('returns empty text when there are no guesses', () => {
    expect(pickBestTranscript([], vocabulary)).toBe('');
  });
});
