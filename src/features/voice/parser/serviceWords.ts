/** First words of most services, in folded text. They tell a service apart from small talk. */
const NOUNS =
  'troca|conserto|reparo|retoque|limpeza|pintura|lavagem|polimento|enceramento|espelhamento|acabamento|martelinho|cera|insulfilm|pelicula|ppf|revisao|reforma|montagem|servico|visita|mao de obra|\\p{L}{3,}cao';
const VERBS =
  'trocar|consertar|reparar|limpar|pintar|lavar|polir|encerar|vitrificar|higienizar|cristalizar|hidratar|aplicar|instalar|montar|reformar|revisar';

export const SERVICE_START = new RegExp(`(?<!\\S)(?:${NOUNS}|${VERBS})(?!\\p{L})`, 'u');
