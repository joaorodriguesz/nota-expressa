import { fold } from '@/shared/utils/text';

const COMMAND = [
  '(?:pode )?(?:finalizar?|finalizei|finalizado|encerrar?|encerrado|concluir|concluido|terminei|acabei|acabou|gerar?|fechar?)(?: o| meu| esse)?(?: orcamento| nota)?',
  '(?:o )?(?:orcamento|nota) (?:esta |ta )?(?:complet[oa]|pront[oa]|finalizad[oa]|fechad[oa]|conclui[dt][oa])',
  '(?:esta |ta )?(?:tudo )?(?:pronto|completo|certo)(?: terminei)?',
  '(?:e )?(?:so|somente) (?:isso|isto)(?: mesmo| ai)?',
  '(?:e )?(?:isso ai|tudo isso|tudo)',
  'fim',
].join('|');
/** "O carro fica pronto" and "polimento completo" are part of the quote, not commands. */
const NEEDS_PAUSE =
  /^(?:(?:esta |ta )?(?:tudo )?(?:pronto|completo|certo)|(?:e )?tudo|fim|acabou)$/;
/** After a price, a date or a number there is nothing left for "pronto" to describe. */
const ENDS_LIKE_DATA =
  /(?:\d|reais|real|centavos|dias?|uteis|mes|meses|pix|cartao|dinheiro|cada|proxim[oa])$/;
/** Only counts as a command when it is the last thing said. */
const AT_THE_END = new RegExp(
  `(?:^|[\\s,.;]+)(?:(?:e|ok|ai|entao|pode)[\\s,]+)*(?:${COMMAND})(?:[\\s,]+(?:${COMMAND}|por favor|obrigad[oa]))*[\\s,.!]*$`,
);

export interface FinishableSpeech {
  /** The speech without the command, so it never becomes a service on the quote. */
  text: string;
  isFinished: boolean;
}

/** Notices when the user says "finalizar" (or something like it) to get the quote ready. */
export function readFinishCommand(transcript: string): FinishableSpeech {
  const text = transcript.normalize('NFC');
  const match = AT_THE_END.exec(fold(text));
  if (!match) return { text, isFinished: false };

  const before = text.slice(0, match.index).trim();
  const command = fold(match[0])
    .replace(/[^a-z ]/g, '')
    .trim();
  const isPaused = before === '' || /[.,;]$/.test(before) || /^\s*[.,;]/.test(match[0]);
  if (NEEDS_PAUSE.test(command) && !isPaused && !ENDS_LIKE_DATA.test(fold(before))) {
    return { text, isFinished: false };
  }
  return { text: before, isFinished: true };
}
