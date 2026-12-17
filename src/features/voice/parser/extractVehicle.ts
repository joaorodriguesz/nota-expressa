import { capitalizeFirst, fold } from '@/shared/utils/text';

import { cutOut, type Extraction } from './boundary';

const BRANDS =
  'honda|toyota|volkswagen|volks|vw|fiat|chevrolet|chevy|gm|ford|hyundai|renault|nissan|jeep|peugeot|citroen|kia|mitsubishi|bmw|mercedes(?: benz)?|audi|volvo|land rover|byd|gwm|caoa chery|chery|suzuki|subaru|porsche|lexus|mini|ram|yamaha|jac';
/** Popular models, enough to notice a car even when nobody says the word "veículo". */
const MODELS =
  'civic|city|fit|hr[ -]?v|cr[ -]?v|wr[ -]?v|corolla(?: cross)?|yaris|etios|hilux(?: sw4)?|sw4|rav[ -]?4|gol|polo|virtus|voyage|fox|saveiro|jetta|golf|t[ -]?cross|nivus|taos|tiguan|amarok|fusca|uno|mobi|argo|cronos|palio|siena|strada|toro|pulse|fastback|titano|onix(?: plus)?|prisma|cruze|tracker|spin|s10|celta|corsa|montana|cobalt|fiesta|focus|ecosport|ranger|fusion|bronco|maverick|hb[ -]?20s?|creta|tucson|ix[ -]?35|santa fe|kwid|sandero|logan|duster|captur|oroch|kardian|kicks|versa|sentra|march|frontier|renegade|compass|commander|wrangler|cherokee|peugeot \\d{3,4}|2008|3008|c3(?: aircross)?|c4(?: cactus)?|sportage|cerato|sorento|l200|pajero|outlander|lancer|tiggo(?: \\d(?: pro)?)?|dolphin(?: mini)?|song(?: plus| pro)?|haval(?: h6)?|cg[ -]?\\d{3}|biz|bros|fazer|xre[ -]?\\d{3}|hornet';
const TRIM =
  'ex[ls]?|lx[sr]?|touring|sport|xei|xrs|altis|gli|gti|ltz?|premier|rs|highline|comfortline|trendline|branc[oa]|pret[oa]|prata|cinza|chumbo|vermelh[oa]|azul|verde|amarel[oa]|bege|marrom|dourad[oa]|turbo|limited|longitude|trailhawk|adventure|trekking|hatch|sedan|suv|1\\.\\d|2\\.0';
/** "2022" or the Brazilian pair of manufacture and model years, "2022/2023". */
export const YEAR = '(?:19|20)\\d{2}(?:\\s*(?:/|barra)?\\s*(?:19|20)\\d{2})?';

const PATTERN = new RegExp(
  `(?:\\b(?:e|tem) (?:o |a |um |uma )?)?(?:\\b(?:o |um |uma |no |do )?(?:carro|veiculo|moto|caminhonete|camionete|caminhao|van)(?: del[ea]| do cliente| da cliente)?(?: e)?(?: o| a| um| uma)?[ :]+)?` +
    `\\b((?:(?:${BRANDS}) )(?:${MODELS}|\\p{L}+[\\w-]*)|(?:${MODELS}))((?: (?:${TRIM}))*)\\b(?:,? (?:ano |modelo |ano modelo )*(${YEAR}))?`,
  'u',
);
/** "Lavagem do Civic": the car is part of the sentence and must stay there. */
const INSIDE_PHRASE = /\p{L}+ (?:d[eoa]|n[oa]|para o|para a|pro|pra) $/u;

/** "Orçamento para a Vanessa do Argo": here the car identifies the client, not the service. */
const AFTER_CLIENT = /(?:orcamento|nota|cliente)(?: \p{L}+){1,3} d[oa] $/u;
const COLOR =
  /^(?:branc[oa]|pret[oa]|prata|cinza|chumbo|vermelh[oa]|azul|verde|amarel[oa]|bege|marrom|dourad[oa])$/;

export interface Vehicle {
  name: string;
  year: string | null;
}

export const formatYear = (spoken: string): string => (spoken.match(/\d{4}/g) ?? []).join('/');

export const formatVehicleName = (raw: string): string =>
  raw
    .split(/\s+/)
    .map((word) => {
      if (COLOR.test(fold(word))) return word.toLowerCase();
      return /\d/.test(word) ||
        fold(word).length <= 2 ||
        /^(bmw|byd|gwm|exl|exs|lxs|lxr|ltz|xei|gli|gti)$/i.test(word)
        ? word.toUpperCase()
        : capitalizeFirst(word);
    })
    .join(' ');

export function extractVehicle(text: string): Extraction<Vehicle> {
  const folded = fold(text);
  const match = PATTERN.exec(folded);
  if (!match?.[1]) return { value: null, rest: text };

  const nameStart = match.index + match[0].indexOf(match[1]);
  const name = text.slice(nameStart, nameStart + match[1].length + (match[2]?.length ?? 0));
  const value = { name: formatVehicleName(name), year: match[3] ? formatYear(match[3]) : null };
  const before = folded.slice(0, match.index);
  const staysInText = INSIDE_PHRASE.test(before) && !AFTER_CLIENT.test(before);
  return {
    value,
    rest: staysInText ? text : cutOut(text, match.index, match.index + match[0].length),
  };
}
