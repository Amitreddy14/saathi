/**
 * Spoken-number understanding for Hindi, Tamil and English.
 *
 * Accepts digits ("76", "७६", "1,50,000"), number words in native script
 * ("छिहत्तर", "எழுபத்தாறு"), romanised words ("chhihattar", "ezhupathi aaru"),
 * English words ("seventy six"), multipliers (hazaar, lakh, ஆயிரம், லட்சம்),
 * fractions (डेढ़ 1.5, ढाई 2.5, साढ़े +0.5, ஒன்றரை 1.5) and digit-by-digit speech with
 * "double"/"triple" ("double five" → 55).
 */
import { phoneticKey, scriptOf, viewOf } from './text';
import type { Lang } from './types';

type NumTok =
  | { kind: 'num'; value: number }
  | { kind: 'digits'; value: number; text: string }
  | { kind: 'mult'; value: number }
  | { kind: 'half' }
  | { kind: 'repeat'; times: number };

/* ---------------------------------------------------------------- Hindi */

/** Hindi number words 0–100 in Devanagari, index = value. */
export const HI_WORDS: readonly string[] = [
  'शून्य', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ', 'दस',
  'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस',
  'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस', 'तीस',
  'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस', 'चालीस',
  'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास', 'पचास',
  'इक्यावन', 'बावन', 'तिरपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ', 'साठ',
  'इकसठ', 'बासठ', 'तिरसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर', 'सत्तर',
  'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी', 'अस्सी',
  'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी', 'नब्बे',
  'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे', 'सौ',
];

/** Extra Devanagari spellings the recognizer is known to produce. */
const HI_EXTRA: ReadonlyArray<[string, number]> = [
  ['पाँच', 5], ['छः', 6], ['छे', 6], ['छै', 6], ['पन्द्रह', 15], ['अठ्ठाईस', 28], ['पैंतिस', 35],
  ['अडतीस', 38], ['सडसठ', 67], ['अडसठ', 68], ['बहतर', 72], ['छियत्तर', 76], ['ज़ीरो', 0],
];

/** Romanised Hindi, several common spellings each. */
const HI_ROMAN: Record<number, readonly string[]> = {
  0: ['shunya', 'sunya', 'zero'], 1: ['ek'], 2: ['do'], 3: ['teen', 'tin'], 4: ['char', 'chaar'],
  5: ['paanch', 'panch', 'paach'], 6: ['chhe', 'chhah', 'che', 'chah', 'chhai'], 7: ['saat'], 8: ['aath', 'aat'],
  9: ['nau'], 10: ['das'], 11: ['gyarah', 'gyara', 'gyaarah'], 12: ['barah', 'bara', 'baarah'],
  13: ['terah', 'tera'], 14: ['chaudah', 'chauda'], 15: ['pandrah', 'pandra'], 16: ['solah', 'sola'],
  17: ['satrah', 'satra'], 18: ['atharah', 'athara', 'attharah'], 19: ['unnees', 'unnis', 'unees'],
  20: ['bees', 'bis'], 21: ['ikkees', 'ikkis'], 22: ['baees', 'bais', 'baais'], 23: ['teis', 'teyees'],
  24: ['chaubees', 'chaubis'], 25: ['pachchees', 'pachis', 'pachees', 'pacchis'], 26: ['chhabbees', 'chhabbis'],
  27: ['sattaees', 'sattais'], 28: ['atthaees', 'atthais', 'athais'], 29: ['untees', 'untis'],
  30: ['tees', 'tis'], 31: ['iktees', 'iktis', 'ikattis'], 32: ['battees', 'battis'], 33: ['taintees', 'taintis', 'tetis'],
  34: ['chauntees', 'chauntis', 'chautis'], 35: ['paintees', 'paintis', 'pentis'], 36: ['chhattees', 'chhattis'],
  37: ['saintees', 'saintis'], 38: ['adtees', 'adtis', 'artis'], 39: ['untaalees', 'untalis'], 40: ['chaalees', 'chalis'],
  41: ['iktaalees', 'iktalis'], 42: ['bayaalees', 'bayalis'], 43: ['taintaalees', 'tetalis'],
  44: ['chavaalees', 'chavalis', 'chaualis'], 45: ['paintaalees', 'paintalis'], 46: ['chhiyaalees', 'chhiyalis'],
  47: ['saintaalees', 'saintalis'], 48: ['adtaalees', 'adtalis', 'artalis'], 49: ['unchaas', 'unchas'],
  50: ['pachaas', 'pachas'], 51: ['ikyaavan', 'ikyavan'], 52: ['baavan', 'bavan'], 53: ['tirpan', 'tirepan'],
  54: ['chauvan'], 55: ['pachpan'], 56: ['chhappan'], 57: ['sattaavan', 'sattavan'],
  58: ['atthaavan', 'atthavan'], 59: ['unsath', 'unsaath'], 60: ['saath'], 61: ['iksath', 'iksaath'],
  62: ['baasath', 'basath'], 63: ['tirsath', 'tresath'], 64: ['chaunsath', 'chausath'], 65: ['painsath', 'pesath'],
  66: ['chhiyaasath', 'chhiyasath'], 67: ['sadsath', 'sarsath'], 68: ['adsath', 'arsath'], 69: ['unhattar'],
  70: ['sattar'], 71: ['ikhattar', 'ikahattar'], 72: ['bahattar'], 73: ['tihattar'], 74: ['chauhattar'],
  75: ['pachhattar', 'pichhattar'], 76: ['chhihattar', 'chihattar', 'chhiyattar'], 77: ['sathattar', 'satattar'],
  78: ['athhattar', 'athattar'], 79: ['unyaasi', 'unasi'], 80: ['assi'], 81: ['ikyaasi', 'ikyasi'],
  82: ['bayaasi', 'bayasi'], 83: ['tiraasi', 'tirasi'], 84: ['chauraasi', 'chaurasi'], 85: ['pachaasi', 'pachasi'],
  86: ['chhiyaasi', 'chhiyasi'], 87: ['sattaasi', 'sattasi'], 88: ['atthaasi', 'atthasi'], 89: ['navaasi', 'navasi'],
  90: ['nabbe'], 91: ['ikyaanve', 'ikyanve'], 92: ['baanve', 'banve'], 93: ['tiraanve', 'tiranve'],
  94: ['chauraanve', 'chauranve'], 95: ['pachaanve', 'pachanve'], 96: ['chhiyaanve', 'chhiyanve'],
  97: ['sattaanve', 'sattanve'], 98: ['atthaanve', 'atthanve'], 99: ['ninyaanve', 'ninyanve'],
};

/* ---------------------------------------------------------------- English */

const EN_UNITS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
] as const;
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'] as const;

/* ---------------------------------------------------------------- Tamil */

const TA_UNITS = ['பூஜ்யம்', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது', 'பத்து'] as const;
const TA_TEENS = ['பதினொன்று', 'பன்னிரண்டு', 'பதிமூன்று', 'பதினான்கு', 'பதினைந்து', 'பதினாறு', 'பதினேழு', 'பதினெட்டு', 'பத்தொன்பது'] as const;

/** Tens words (20..90) and the stem used when a unit follows (எழுபது → எழுபத் + தாறு). */
const TA_TENS: ReadonlyArray<{ value: number; word: string; stem: string; join: 'த' | 'ற' }> = [
  { value: 20, word: 'இருபது', stem: 'இருபத்', join: 'த' },
  { value: 30, word: 'முப்பது', stem: 'முப்பத்', join: 'த' },
  { value: 40, word: 'நாற்பது', stem: 'நாற்பத்', join: 'த' },
  { value: 50, word: 'ஐம்பது', stem: 'ஐம்பத்', join: 'த' },
  { value: 60, word: 'அறுபது', stem: 'அறுபத்', join: 'த' },
  { value: 70, word: 'எழுபது', stem: 'எழுபத்', join: 'த' },
  { value: 80, word: 'எண்பது', stem: 'எண்பத்', join: 'த' },
  { value: 90, word: 'தொண்ணூறு', stem: 'தொண்ணூற்', join: 'ற' },
];

/** How a unit is written right after a tens stem (த்/ற் + vowel sign merge). */
const TA_UNIT_AFTER: Record<'த' | 'ற', readonly string[]> = {
  த: ['', 'தொன்று', 'திரண்டு', 'துமூன்று', 'துநான்கு', 'தைந்து', 'தாறு', 'தேழு', 'தெட்டு', 'தொன்பது'],
  ற: ['', 'றொன்று', 'றிரண்டு', 'றுமூன்று', 'றுநான்கு', 'றைந்து', 'றாறு', 'றேழு', 'றெட்டு', 'றொன்பது'],
};

/** Distinctive pieces that identify a unit inside a merged compound. Order matters (9 before 1). */
const TA_UNIT_MARKERS: ReadonlyArray<[string, number]> = [
  ['ொன்பது', 9], ['ஒன்பது', 9], ['ொன்று', 1], ['ஒன்று', 1], ['ரண்டு', 2], ['மூன்று', 3], ['நான்கு', 4],
  ['ைந்து', 5], ['ஐந்து', 5], ['ாறு', 6], ['ஆறு', 6], ['ேழு', 7], ['ஏழு', 7], ['ெட்டு', 8], ['எட்டு', 8],
];

const TA_EXTRA: ReadonlyArray<[string, number]> = [
  ['ஒரு', 1], ['ரெண்டு', 2], ['மூணு', 3], ['நாலு', 4], ['அஞ்சு', 5], ['பூஜ்ஜியம்', 0], ['ஜீரோ', 0],
];

const TA_ROMAN: Record<number, readonly string[]> = {
  0: ['poojyam', 'pujyam'], 1: ['onnu', 'onru', 'ondru', 'oru'], 2: ['rendu', 'irandu'], 3: ['moonu', 'moonru', 'mundru'],
  4: ['naalu', 'naangu', 'nangu'], 5: ['anju', 'ainthu', 'aindhu'], 6: ['aaru'], 7: ['ezhu', 'elu'], 8: ['ettu'],
  9: ['ombodhu', 'onbathu', 'onpathu'], 10: ['pathu', 'paththu'], 20: ['irubathu', 'irupathu', 'irubadhu'],
  30: ['muppathu', 'muppadhu'], 40: ['naarpathu', 'narpathu'], 50: ['aimbathu', 'aimpathu', 'ambathu', 'ambadhu'],
  60: ['arubathu', 'arupathu', 'arubadhu'], 70: ['ezhubathu', 'ezhupathu', 'elupathu', 'ezhubadhu'],
  80: ['enbathu', 'embathu', 'enpathu'], 90: ['thonnooru', 'thonnuru'],
};

/* ---------------------------------------------------------------- multipliers and modifiers */

const MULTIPLIERS: ReadonlyArray<[readonly string[], number]> = [
  [['hundred', 'sau', 'सौ', 'நூறு', 'nooru', 'nuru'], 100],
  [['हजार', 'hazaar', 'hazar', 'hajar', 'hajaar', 'thousand', 'ஆயிரம்', 'aayiram', 'ayiram'], 1000],
  [['लाख', 'lakh', 'lakhs', 'lac', 'lacs', 'laakh', 'லட்சம்', 'லட்சத்து', 'லட்சத்துக்கு', 'latcham', 'latsam', 'laksham', 'lacham'], 100000],
  [['करोड', 'crore', 'crores', 'கோடி'], 10000000],
];
const FRACTIONS: ReadonlyArray<[string, number]> = [
  ['डेढ', 1.5], ['dedh', 1.5], ['ढाई', 2.5], ['dhai', 2.5], ['ஒன்றரை', 1.5], ['onnarai', 1.5], ['இரண்டரை', 2.5], ['rendarai', 2.5],
];
const HALF_PREFIX = ['साढे', 'sadhe', 'saadhe', 'sade'];
const REPEATS: ReadonlyArray<[readonly string[], number]> = [
  [['double', 'डबल', 'டபுள்'], 2],
  [['triple', 'ट्रिपल', 'ட்ரிபிள்'], 3],
];

/* ---------------------------------------------------------------- lookup tables */

const latinTable = new Map<string, NumTok>();
const nativeTable = new Map<string, NumTok>();

function addWord(word: string, tok: NumTok): void {
  if (scriptOf(word) === 'latn') latinTable.set(phoneticKey(word), tok);
  else nativeTable.set(viewOf(word).normalized, tok);
}

HI_WORDS.forEach((w, i) => { if (i < 100) addWord(w, { kind: 'num', value: i }); });
HI_EXTRA.forEach(([w, v]) => addWord(w, { kind: 'num', value: v }));
TA_UNITS.forEach((w, i) => addWord(w, { kind: 'num', value: i }));
TA_TEENS.forEach((w, i) => addWord(w, { kind: 'num', value: 11 + i }));
TA_TENS.forEach((t) => addWord(t.word, { kind: 'num', value: t.value }));
TA_EXTRA.forEach(([w, v]) => addWord(w, { kind: 'num', value: v }));
Object.entries(HI_ROMAN).forEach(([v, ws]) => ws.forEach((w) => addWord(w, { kind: 'num', value: Number(v) })));
Object.entries(TA_ROMAN).forEach(([v, ws]) => ws.forEach((w) => addWord(w, { kind: 'num', value: Number(v) })));
EN_UNITS.forEach((w, i) => addWord(w, { kind: 'num', value: i }));
EN_TENS.forEach((w, i) => { if (w) addWord(w, { kind: 'num', value: i * 10 }); });
MULTIPLIERS.forEach(([ws, m]) => ws.forEach((w) => addWord(w, { kind: 'mult', value: m })));
FRACTIONS.forEach(([w, v]) => addWord(w, { kind: 'num', value: v }));
HALF_PREFIX.forEach((w) => addWord(w, { kind: 'half' }));
REPEATS.forEach(([ws, n]) => ws.forEach((w) => addWord(w, { kind: 'repeat', times: n })));

/** Romanised Tamil tens stems for "ezhupathi aaru" style compounds. */
const TA_ROMAN_TENS_STEMS: ReadonlyArray<[string, number]> = Object.entries(TA_ROMAN)
  .filter(([v]) => Number(v) >= 20 && Number(v) <= 90)
  .flatMap(([v, ws]) => ws.map((w): [string, number] => [phoneticKey(w).replace(/u$/, ''), Number(v)]));

/* ---------------------------------------------------------------- token classification */

function classifyTamil(token: string): NumTok[] {
  const exact = nativeTable.get(token);
  if (exact) return [exact];
  // ஐம்பதாயிரம் = ஐம்பது + ஆயிரம் (50 × 1000)
  const ayiram = token.indexOf('ாயிரம்');
  if (ayiram > 0) {
    const head = classifyTamil(`${token.slice(0, ayiram)}ு`);
    if (head.length > 0) return [...head, { kind: 'mult', value: 1000 }];
  }
  // நூற்று + unit (101–109)
  if (token.startsWith('நூற்')) {
    const rest = token.slice('நூற்'.length);
    const unit = TA_UNIT_MARKERS.find(([m]) => rest.includes(m));
    return [{ kind: 'num', value: 100 + (unit ? unit[1] : 0) }];
  }
  for (const t of TA_TENS) {
    if (token.startsWith(t.stem)) {
      const rest = token.slice(t.stem.length);
      const unit = TA_UNIT_MARKERS.find(([m]) => rest.includes(m));
      return [{ kind: 'num', value: t.value + (unit ? unit[1] : 0) }];
    }
  }
  return [];
}

function classifyLatin(token: string): NumTok[] {
  const m = /^(\d+(?:\.\d+)?)(k|l)$/.exec(token);
  if (m && m[1]) {
    const base: NumTok = { kind: 'digits', value: Number(m[1]), text: m[1] };
    return [base, { kind: 'mult', value: m[2] === 'k' ? 1000 : 100000 }];
  }
  const key = phoneticKey(token);
  const exact = latinTable.get(key);
  if (exact) return [exact];
  // Romanised Tamil compounds: "ezhupathiaaru", "ezhupathi" (+ next token "aaru")
  for (const [stem, tens] of TA_ROMAN_TENS_STEMS) {
    if (key.startsWith(stem) && key.length > stem.length && key.length <= stem.length + 6) {
      const rest = key.slice(stem.length).replace(/^(u|i|thi|ti|tu)/, '');
      const unit = rest ? latinTable.get(rest) : undefined;
      if (unit && unit.kind === 'num' && unit.value < 10) return [{ kind: 'num', value: tens + unit.value }];
      if (rest === '') return [{ kind: 'num', value: tens }];
    }
  }
  return [];
}

function classify(token: string): NumTok[] {
  const script = scriptOf(token);
  if (script === 'digit') return [{ kind: 'digits', value: Number(token), text: token }];
  if (script === 'latn') return classifyLatin(token);
  if (script === 'taml') return classifyTamil(token);
  if (script === 'deva') {
    const exact = nativeTable.get(token);
    return exact ? [exact] : [];
  }
  return [];
}

/* ---------------------------------------------------------------- public API */

export interface NumberGroup {
  value: number;
  /** Largest multiplier (100, 1000, 100000, …) used inside the group, or null. */
  multiplier: number | null;
  /** True when the group started from digits ("76") rather than words. */
  fromDigits: boolean;
}

/**
 * Find the numbers in an utterance. Adjacent number words combine into one number
 * ("seventy six" → 76, "ek lakh pachaas hazaar" → 150000); a non-number word or a new
 * digit string starts a new number ("ek se do lakh" → [1, 200000]).
 */
export function extractNumberGroups(text: string): NumberGroup[] {
  const { tokens } = viewOf(text);
  const groups: NumberGroup[] = [];
  let total = 0;
  let current = 0;
  let active = false;
  let multiplier: number | null = null;
  let fromDigits = false;
  let pendingHalf = false;

  const flush = (): void => {
    if (active) groups.push({ value: total + current, multiplier, fromDigits });
    total = 0;
    current = 0;
    active = false;
    multiplier = null;
    fromDigits = false;
  };

  for (const token of tokens) {
    const toks = classify(token);
    if (toks.length === 0) {
      flush();
      pendingHalf = false;
      continue;
    }
    for (const t of toks) {
      if (t.kind === 'repeat') continue;
      if (t.kind === 'half') {
        pendingHalf = true;
        continue;
      }
      if (t.kind === 'mult') {
        if (t.value >= 1000) {
          total += (active ? current || (total === 0 ? 1 : 0) : 1) * t.value;
          current = 0;
        } else {
          current = (active && current > 0 ? current : 1) * t.value;
        }
        active = true;
        multiplier = Math.max(multiplier ?? 0, t.value);
        continue;
      }
      const value = t.value + (pendingHalf ? 0.5 : 0);
      pendingHalf = false;
      if (t.kind === 'digits') {
        flush();
        current = value;
        active = true;
        fromDigits = true;
        continue;
      }
      const canCombine =
        active &&
        (current === 0 ||
          (current % 10 === 0 && current < 100 && value < 10) ||
          (current % 100 === 0 && value < 100));
      if (active && !canCombine) flush();
      current += value;
      active = true;
    }
  }
  flush();
  return groups;
}

/** Convenience: the plain values of extractNumberGroups. */
export function extractNumbers(text: string): number[] {
  return extractNumberGroups(text).map((g) => g.value);
}

/**
 * Read a spoken digit sequence, as used for the last four bank digits:
 * "4 5 2 1", "चार पांच दो एक", "45 21", "double five two one" → "4521" / "5521".
 */
export function extractDigitSequence(text: string): string {
  const { tokens } = viewOf(text);
  let out = '';
  let repeat = 1;
  for (const token of tokens) {
    for (const t of classify(token)) {
      if (t.kind === 'repeat') {
        repeat = t.times;
        continue;
      }
      let piece: string | null = null;
      if (t.kind === 'digits') piece = t.text.replace(/\D/g, '');
      else if (t.kind === 'num' && Number.isInteger(t.value) && t.value < 100) piece = String(t.value);
      if (piece === null) continue;
      out += piece.length === 1 ? piece.repeat(repeat) : piece;
      repeat = 1;
    }
  }
  return out;
}

/* ---------------------------------------------------------------- numbers to words (for read-back) */

const HI_DIGIT = ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पांच', 'छह', 'सात', 'आठ', 'नौ'] as const;
const TA_DIGIT = ['பூஜ்யம்', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது'] as const;

function enWords(n: number): string {
  if (n < 20) return EN_UNITS[n] ?? String(n);
  if (n < 100) {
    const tens = EN_TENS[Math.floor(n / 10)] ?? '';
    return n % 10 === 0 ? tens : `${tens} ${EN_UNITS[n % 10] ?? ''}`;
  }
  const rest = n % 100;
  const head = `${EN_UNITS[Math.floor(n / 100)] ?? ''} hundred`;
  return rest === 0 ? head : `${head} ${enWords(rest)}`;
}

function hiWords(n: number): string {
  if (n <= 100) return HI_WORDS[n] ?? String(n);
  const rest = n % 100;
  const head = `${HI_WORDS[Math.floor(n / 100)] ?? ''} सौ`;
  return rest === 0 ? head : `${head} ${HI_WORDS[rest] ?? ''}`;
}

function taWords(n: number): string {
  if (n <= 10) return TA_UNITS[n] ?? String(n);
  if (n < 20) return TA_TEENS[n - 11] ?? String(n);
  if (n < 100) {
    const tens = TA_TENS.find((t) => t.value === Math.floor(n / 10) * 10);
    if (!tens) return String(n);
    const unit = n % 10;
    return unit === 0 ? tens.word : `${tens.stem}${TA_UNIT_AFTER[tens.join][unit] ?? ''}`;
  }
  if (n === 100) return 'நூறு';
  if (n < 200) return `நூற்று ${taWords(n - 100)}`;
  return String(n);
}

/** Whole number 0–199 in words, in the given language. Other numbers fall back to digits. */
export function numberToWords(n: number, lang: Lang): string {
  if (!Number.isInteger(n) || n < 0 || n >= 200) return String(n);
  if (lang === 'hi') return hiWords(n);
  if (lang === 'ta') return taWords(n);
  return enWords(n);
}

/** Speak a digit string one digit at a time: "4521" → "चार, पांच, दो, एक". */
export function digitsToWords(digits: string, lang: Lang): string {
  const table: readonly string[] = lang === 'hi' ? HI_DIGIT : lang === 'ta' ? TA_DIGIT : EN_UNITS;
  return digits
    .split('')
    .filter((c) => /\d/.test(c))
    .map((c) => table[Number(c)] ?? c)
    .join(', ');
}
