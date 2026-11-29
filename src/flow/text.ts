/**
 * Text normalisation and phrase matching shared by the interpreter, number parser and
 * state matcher. Handles three scripts: Devanagari (Hindi), Tamil and Latin (English,
 * romanised Hindi/Tamil, Hinglish, Tanglish).
 */

export type Script = 'deva' | 'taml' | 'latn' | 'digit' | 'other';

const DEVANAGARI = /[ऀ-ॿ]/;
const TAMIL = /[஀-௿]/;
const LATIN = /[a-z]/;

/**
 * Normalise recognised speech for matching:
 * NFC, Hindi nukta removed (ज़ → ज), chandrabindu → anusvara (हाँ → हां),
 * Devanagari/Tamil digits → ASCII, Indian digit grouping removed (1,50,000 → 150000),
 * lowercase, punctuation → spaces.
 */
export function normalizeText(input: string): string {
  let s = input
    .normalize('NFD')
    .replace(/़/g, '')
    .replace(/ँ/g, 'ं')
    .normalize('NFC');
  s = s
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[௦-௯]/g, (d) => String(d.charCodeAt(0) - 0x0be6));
  s = s.toLowerCase();
  let prev = '';
  while (prev !== s) {
    prev = s;
    s = s.replace(/(\d),(\d)/, '$1$2');
  }
  s = s.replace(/['’`]/g, ''); // father's → fathers
  s = s.replace(/[^\p{L}\p{M}\p{N}.\s]/gu, ' ');
  s = s.replace(/(?<!\d)\.|\.(?!\d)/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

export function tokenize(normalized: string): string[] {
  return normalized.length === 0 ? [] : normalized.split(' ');
}

export function scriptOf(token: string): Script {
  if (/^\d+(\.\d+)?$/.test(token)) return 'digit';
  if (DEVANAGARI.test(token)) return 'deva';
  if (TAMIL.test(token)) return 'taml';
  if (LATIN.test(token)) return 'latn';
  return 'other';
}

/**
 * Spelling-tolerant key for romanised words, so "pachchees", "pachees" and "pachchis"
 * meet halfway. Long vowels ee/oo fold to i/u, w → v, repeated consonants collapse.
 * The vowel "aa" and the letter h are kept so "saat" (7) and "saath" (60) stay apart.
 */
export function phoneticKey(latin: string): string {
  return latin
    .toLowerCase()
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/w/g, 'v')
    .replace(/([b-df-gj-np-tv-z])\1+/g, '$1')
    .replace(/h{2,}/g, 'h');
}

/** Precomputed view of one utterance, built once and shared by every matcher. */
export interface TextView {
  normalized: string;
  tokens: string[];
  /** Phonetic keys of Latin tokens (same index as tokens; '' for non-Latin). */
  keys: string[];
  /** Phonetic keys of Latin tokens joined by single spaces, for multi-word phrases. */
  joinedKeys: string;
}

export function viewOf(text: string): TextView {
  const normalized = normalizeText(text);
  const tokens = tokenize(normalized);
  const keys = tokens.map((t) => (scriptOf(t) === 'latn' ? phoneticKey(t) : ''));
  return { normalized, tokens, keys, joinedKeys: keys.filter(Boolean).join(' ') };
}

interface CompiledForm {
  script: Script;
  /** Normalised form (Indic) or phonetic key (Latin). */
  value: string;
  multiword: boolean;
  /** Tamil stem without its last two code units, for suffix-inflected words. */
  stem: string | null;
}

function compileForm(form: string): CompiledForm {
  const normalized = normalizeText(form);
  const script = scriptOf(normalized.replace(/\s/g, ''));
  const multiword = normalized.includes(' ');
  const value =
    script === 'latn' ? normalized.split(' ').map(phoneticKey).join(' ') : normalized;
  const stem = script === 'taml' && !multiword && value.length >= 6 ? value.slice(0, -2) : null;
  return { script, value, multiword, stem };
}

function matchesForm(view: TextView, f: CompiledForm): boolean {
  if (f.script === 'latn') {
    if (f.multiword) return ` ${view.joinedKeys} `.includes(` ${f.value} `);
    return view.keys.some((k) => k === f.value || (f.value.length >= 4 && k.startsWith(f.value)));
  }
  if (f.multiword) return view.normalized.includes(f.value);
  return view.tokens.some((t) => {
    if (t === f.value) return true;
    if (f.value.length >= 3 && t.startsWith(f.value)) return true;
    return f.stem !== null && t.startsWith(f.stem);
  });
}

export type Matcher = (view: TextView) => boolean;

/** Build a matcher that is true when any of the forms appears in the utterance. */
export function phraseMatcher(forms: readonly string[]): Matcher {
  const compiled = forms.map(compileForm);
  return (view) => compiled.some((f) => matchesForm(view, f));
}

/** Plain edit distance, used for fuzzy state-name matching. */
export function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0] ?? 0;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j] ?? 0;
      const left = prev[j - 1] ?? 0;
      prev[j] = Math.min(up + 1, left + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length] ?? 0;
}
