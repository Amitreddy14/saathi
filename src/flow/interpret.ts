/**
 * Turns one recognised utterance into structured meaning. Pure and language-agnostic:
 * the same function reads Hindi, Tamil, English and any mix of them.
 */
import { LEXICON, type Concept } from '../data/lexicon';
import { matchState, type StateMatch } from '../data/states';
import { extractDigitSequence, extractNumberGroups, type NumberGroup } from './numbers';
import { phraseMatcher, scriptOf, viewOf, type Matcher } from './text';
import type { Gender, IncomeBand, Lang, Need, Relation } from './types';

export type Command = 'human' | 'help' | 'wait' | 'back' | 'repeat';
export type Answer = 'yes' | 'no' | 'ambiguous' | null;

export interface Understanding {
  raw: string;
  normalized: string;
  tokens: string[];
  concepts: ReadonlySet<Concept>;
  /** Yes/no reading. "ambiguous" when both were said ("haan… nahi"). */
  answer: Answer;
  /** Command that should interrupt the current step, already de-conflicted. */
  command: Command | null;
  need: Need | null;
  relation: Relation | null;
  gender: Gender | null;
  langChoice: Lang | null;
  /** Language suggested by the script of the words (Devanagari → hi, Tamil → ta). */
  scriptLang: Lang | null;
  numbers: NumberGroup[];
  digits: string;
  income: IncomeBand | null;
  state: StateMatch | null;
  isEmpty: boolean;
}

const MATCHERS = Object.fromEntries(
  (Object.keys(LEXICON) as Concept[]).map((c) => [c, phraseMatcher(LEXICON[c])]),
) as Record<Concept, Matcher>;

/** Concepts that carry an answer; if present, a bare "help" word is not treated as a command. */
const CONTENT_CONCEPTS: readonly Concept[] = ['PENSION', 'RATION', 'FATHER', 'MOTHER', 'SELF', 'FEMALE', 'MALE', 'YES', 'NO'];

/** Income bands, in rupees per year. */
export function bandForAmount(amount: number): IncomeBand {
  if (amount < 50_000) return 'lt50k';
  if (amount <= 100_000) return '50k-1l';
  if (amount <= 200_000) return '1l-2l';
  return 'gt2l';
}

/**
 * Read a yearly income from speech: "pachaas hazaar se kam", "ek se do lakh",
 * "डेढ़ लाख", "महीने के 5000" (monthly × 12), "दो लाख से ज्यादा", "no income".
 */
export function readIncome(groups: readonly NumberGroup[], concepts: ReadonlySet<Concept>): IncomeBand | null {
  if (concepts.has('NO_INCOME') && groups.length === 0) return 'lt50k';
  if (groups.length === 0) return null;
  const withMult = groups.find((g) => g.multiplier !== null && g.multiplier >= 1000);
  const amounts = groups.map((g) => {
    // "ek se do lakh": the first number borrows the multiplier of the second.
    if (g.multiplier === null && g.value < 1000 && withMult) return g.value * (withMult.multiplier ?? 1);
    return g.value;
  });
  let amount = Math.max(...amounts);
  if (amount < 1000) return null; // "pachaas" alone is too ambiguous to guess
  if (concepts.has('MONTHLY')) amount *= 12;
  if (concepts.has('BELOW') && !concepts.has('ABOVE')) return bandForAmount(amount - 1);
  if (concepts.has('ABOVE') && !concepts.has('BELOW')) return bandForAmount(amount + 1);
  return bandForAmount(amount);
}

function detectScriptLang(tokens: readonly string[]): Lang | null {
  let deva = 0;
  let taml = 0;
  let latn = 0;
  for (const t of tokens) {
    const s = scriptOf(t);
    if (s === 'deva') deva++;
    else if (s === 'taml') taml++;
    else if (s === 'latn') latn++;
  }
  const max = Math.max(deva, taml, latn);
  if (max === 0) return null;
  if (deva === max) return 'hi';
  if (taml === max) return 'ta';
  return 'en';
}

export function interpret(raw: string): Understanding {
  const view = viewOf(raw);
  const concepts = new Set<Concept>();
  for (const c of Object.keys(MATCHERS) as Concept[]) {
    if (MATCHERS[c](view)) concepts.add(c);
  }

  const yes = concepts.has('YES');
  const no = concepts.has('NO');
  const has = concepts.has('HAS');
  let answer: Answer = null;
  if (yes && no) answer = 'ambiguous';
  else if (no) answer = 'no';
  else if (yes || has) answer = 'yes';

  const numbers = extractNumberGroups(raw);
  const short = view.tokens.length <= 3;
  const hasContent = CONTENT_CONCEPTS.some((c) => concepts.has(c)) || numbers.length > 0;
  let command: Command | null = null;
  if (concepts.has('HUMAN')) command = 'human';
  else if (short && concepts.has('WAIT') && !hasContent) command = 'wait';
  else if (short && concepts.has('BACK') && !hasContent) command = 'back';
  else if (short && concepts.has('REPEAT') && !hasContent) command = 'repeat';
  else if (concepts.has('HELP') && !hasContent) command = 'help';

  let relation: Relation | null = null;
  const father = concepts.has('FATHER');
  const mother = concepts.has('MOTHER');
  if (father && !mother) relation = 'father';
  else if (mother && !father) relation = 'mother';
  else if (!father && !mother && concepts.has('SELF')) relation = 'self';

  let gender: Gender | null = null;
  const female = concepts.has('FEMALE');
  const male = concepts.has('MALE');
  if (female && !male) gender = 'female';
  else if (male && !female) gender = 'male';

  let langChoice: Lang | null = null;
  const langs = (['LANG_HI', 'LANG_TA', 'LANG_EN'] as const).filter((c) => concepts.has(c));
  if (langs.length === 1) langChoice = langs[0] === 'LANG_HI' ? 'hi' : langs[0] === 'LANG_TA' ? 'ta' : 'en';

  let need: Need | null = null;
  if (concepts.has('PENSION')) need = 'pension';
  else if (concepts.has('RATION')) need = 'ration';

  return {
    raw,
    normalized: view.normalized,
    tokens: view.tokens,
    concepts,
    answer,
    command,
    need,
    relation,
    gender,
    langChoice,
    scriptLang: detectScriptLang(view.tokens),
    numbers,
    digits: extractDigitSequence(raw),
    income: readIncome(numbers, concepts),
    state: matchState(raw),
    isEmpty: view.tokens.length === 0,
  };
}
