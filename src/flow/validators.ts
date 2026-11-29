/**
 * Field validation. Each validator returns either a clean value or a reason code that
 * the state machine turns into a short spoken explanation.
 */
import { normalizeText, scriptOf } from './text';
import type { Understanding } from './interpret';

export type Validation<T> = { ok: true; value: T } | { ok: false; reason: ValidationReason };
export type ValidationReason =
  | 'missing'
  | 'age_range'
  | 'bank_too_few'
  | 'bank_too_many'
  | 'name_invalid'
  | 'village_invalid';

export const AGE_MIN = 18;
export const AGE_MAX = 110;

export function validateAge(u: Understanding): Validation<number> {
  const candidate = u.numbers.find((g) => g.value > 0 && g.value < 200 && Number.isInteger(g.value));
  if (!candidate) return { ok: false, reason: 'missing' };
  if (candidate.value < AGE_MIN || candidate.value > AGE_MAX) return { ok: false, reason: 'age_range' };
  return { ok: true, value: candidate.value };
}

/**
 * Last four digits of the bank account. If the user reads out the whole account
 * number we refuse it rather than storing it: privacy rule, only four digits ever.
 */
export function validateBank4(u: Understanding): Validation<string> {
  const d = u.digits;
  if (d.length === 0) return { ok: false, reason: 'missing' };
  if (d.length < 4) return { ok: false, reason: 'bank_too_few' };
  if (d.length > 4) return { ok: false, reason: 'bank_too_many' };
  return { ok: true, value: d };
}

/** Filler words people wrap around a name or place ("mera naam … hai"). */
const NAME_FILLERS = new Set(
  [
    'मेरा', 'मेरी', 'उनका', 'उनकी', 'इनका', 'पिताजी', 'माताजी', 'का', 'की', 'नाम', 'है', 'हैं', 'जी', 'तो',
    'mera', 'meri', 'unka', 'unki', 'naam', 'hai', 'hain', 'ji', 'my', 'his', 'her', 'name', 'is', 'the', 'its', 'it',
    'father', 'fathers', 'mother', 'mothers', 'full',
    'என்', 'என்னுடைய', 'அவர்', 'அவருடைய', 'பெயர்', 'அப்பா', 'அம்மா', 'அப்பாவின்', 'அம்மாவின்', 'peyar',
  ].map((w) => normalizeText(w)),
);

const PLACE_FILLERS = new Set(
  [
    'मेरा', 'मेरे', 'हमारा', 'गांव', 'गाव', 'शहर', 'का', 'के', 'नाम', 'है', 'से', 'में', 'हूं', 'हैं', 'जी',
    'mera', 'hamara', 'gaon', 'gaav', 'shahar', 'ka', 'naam', 'hai', 'se', 'mein', 'my', 'our', 'village', 'town',
    'city', 'is', 'the', 'name', 'from', 'in', 'of', 'i', 'am', 'live',
    'என்', 'எங்கள்', 'ஊர்', 'கிராமம்', 'பெயர்', 'நான்', 'இருக்கேன்', 'oor', 'ooru',
  ].map((w) => normalizeText(w)),
);

function cleanWords(raw: string, fillers: ReadonlySet<string>, maxWords: number): string | null {
  const tokens = normalizeText(raw)
    .split(' ')
    .filter((t) => t.length > 0 && !fillers.has(t) && scriptOf(t) !== 'digit' && /^[\p{L}\p{M}]+$/u.test(t));
  if (tokens.length === 0 || tokens.length > maxWords) return null;
  const joined = tokens
    .map((t) => (scriptOf(t) === 'latn' ? t.charAt(0).toUpperCase() + t.slice(1) : t))
    .join(' ');
  return joined.length >= 2 && joined.length <= 60 ? joined : null;
}

export function validateName(u: Understanding): Validation<string> {
  const name = cleanWords(u.raw, NAME_FILLERS, 5);
  return name ? { ok: true, value: name } : { ok: false, reason: 'name_invalid' };
}

export function validateVillage(u: Understanding): Validation<string> {
  const place = cleanWords(u.raw, PLACE_FILLERS, 4);
  return place ? { ok: true, value: place } : { ok: false, reason: 'village_invalid' };
}
