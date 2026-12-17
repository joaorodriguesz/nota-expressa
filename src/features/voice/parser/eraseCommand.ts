import { fold } from '@/shared/utils/text';

/** "Apagar o orçamento" at the end of the speech, with or without the answer to "tem certeza?". */
const ERASE_QUOTE =
  /(?:^|[\s,.;]+)(?:apagar?|remover?|excluir?|deletar?|cancelar?)(?: (?:o|esse|este|meu|todo))* (?:orcamento|nota|tudo)(?: (?:todo|inteiro))?[\s,.!?]*(?:(sim|pode|pode apagar|confirmo|confirma|isso|tenho certeza)|(nao|deixa|cancela|desfazer?))?[\s,.!?]*$/;

const REFUSED =
  /(?:apagar?|remover?|excluir?|deletar?|cancelar?)(?: (?:o|esse|este|meu|todo))* (?:orcamento|nota|tudo)(?: (?:todo|inteiro))?[\s,.!?]*(?:nao|deixa|cancela)(?![\p{L}])/gu;

export interface EraseRequest {
  /** The speech without the request. */
  text: string;
  answer: 'waiting' | 'yes' | 'no';
}

/** Erasing a saved quote cannot be undone, so it takes a second word from the user. */
export function readEraseRequest(transcript: string): EraseRequest | null {
  const text = transcript.normalize('NFC');
  const match = ERASE_QUOTE.exec(fold(text));
  if (!match) return null;
  return {
    text: text.slice(0, match.index).trim(),
    answer: match[1] ? 'yes' : match[2] ? 'no' : 'waiting',
  };
}

/** Drops "apagar o orçamento... não", so a change of mind leaves everything as it was. */
export function withoutRefusedErase(transcript: string): string {
  const text = transcript.normalize('NFC');
  let result = '';
  let cursor = 0;
  for (const match of fold(text).matchAll(REFUSED)) {
    result += text.slice(cursor, match.index);
    cursor = match.index + match[0].length;
  }
  return result + text.slice(cursor);
}
