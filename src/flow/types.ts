/** Shared domain types for Saathi. Pure data, no browser APIs. */

export type Lang = 'hi' | 'ta' | 'en';
export const LANGS: readonly Lang[] = ['hi', 'ta', 'en'];

/** BCP-47 tags used by the speech engines. */
export const SPEECH_TAG: Record<Lang, string> = { hi: 'hi-IN', ta: 'ta-IN', en: 'en-IN' };

export type Localized = Record<Lang, string>;

export type Relation = 'self' | 'father' | 'mother';
export type Gender = 'female' | 'male';
export type Need = 'pension' | 'ration';
export type IncomeBand = 'lt50k' | '50k-1l' | '1l-2l' | 'gt2l';
export type SchemeId = 'OAP-01' | 'WID-01' | 'RAT-01';

/** The person who will receive the benefit (may be the speaker or a parent). */
export interface Applicant {
  relation?: Relation;
  gender?: Gender;
  age?: number;
  stateCode?: string;
  widow?: boolean;
  land?: boolean;
  incomeBand?: IncomeBand;
}

/** Form fields collected after a scheme is matched. */
export interface ApplicationForm {
  name?: string;
  village?: string;
  /** Only the last four digits of the bank account. Never the full number. */
  bank4?: string;
}

/** One line Saathi says: `speak` goes to text-to-speech, `show` goes to the caption. */
export interface Utterance {
  lang: Lang;
  speak: string;
  show: string;
}
