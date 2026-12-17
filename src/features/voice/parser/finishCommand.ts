import { fold } from '@/shared/utils/text';

const COMMAND =
  '(?:pode )?(?:finalizar?|finalizei|finalizado|encerrar?|concluir|terminei|gerar?)(?: o| meu)?(?: orcamento| nota)?' +
  '|fechar o orcamento|(?:e )?(?:so|somente) isso|pronto(?: terminei| finalizar?)?';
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
  return match
    ? { text: text.slice(0, match.index).trim(), isFinished: true }
    : { text, isFinished: false };
}
