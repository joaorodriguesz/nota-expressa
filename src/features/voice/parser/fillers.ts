import { fold } from '@/shared/utils/text';

const SEPARATORS = '[\\s,.:;]';
/** "Placa está errada, o certo é...": talk about the correction, not the correction itself. */
const LEADING = new RegExp(
  `^(?:${SEPARATORS}|(?:(?:nao |que )?(?:esta |ta |foi |era )?(?:valor |preco )?errad[oa]|na verdade|o certo|o correto|coloca[r]?|bota[r]?|poe)(?![\\p{L}]))+`,
  'u',
);
/** "Não, espera, serviço 2...": hesitation right before a command. */
const TRAILING = new RegExp(
  `(?:(?:^|${SEPARATORS})(?:nao|opa|ops|epa|espera|pera|calma|desculpa|esqueci(?: d[eo])?(?: (?:falar|dizer|colocar))?|e)(?=$|${SEPARATORS})${SEPARATORS}*)+$`,
  'u',
);
/** An order still being said: "apagar..." */
const UNFINISHED_ERASE = new RegExp(
  `(?:^|${SEPARATORS})(?:apagar?|remover?|tirar?|excluir?|deletar?|cancelar?)(?: (?:o|a|os|as|esse|este))?${SEPARATORS}*$`,
  'u',
);

export function withoutFillers(text: string): string {
  const start = LEADING.exec(fold(text))?.[0].length ?? 0;
  const rest = text.slice(start);
  const end = TRAILING.exec(fold(rest))?.index ?? rest.length;
  const spoken = rest.slice(0, end);
  return spoken.slice(0, UNFINISHED_ERASE.exec(fold(spoken))?.index ?? spoken.length);
}
