/**
 * Mock government service. Stands in for a real scheme-matching and application API.
 * It validates its input like a real server would ("never trust the frontend"),
 * and never receives full Aadhaar or bank numbers.
 */
import { SCHEMES, type Scheme } from '../data/schemes';
import type { Applicant, ApplicationForm, Lang, Need, SchemeId } from '../flow/types';

export function isEligible(scheme: Scheme, applicant: Applicant, need: Need): boolean {
  const r = scheme.rule;
  if (!r.needs.includes(need)) return false;
  if (applicant.incomeBand === undefined || !r.incomeBands.includes(applicant.incomeBand)) return false;
  if (r.minAge !== undefined && (applicant.age === undefined || applicant.age < r.minAge)) return false;
  if (r.requiresFemale && applicant.gender !== 'female') return false;
  if (r.requiresWidow && applicant.widow !== true) return false;
  return true;
}

/** Schemes the applicant qualifies for, most specific first. */
export function matchSchemes(applicant: Applicant, need: Need): Scheme[] {
  return SCHEMES.filter((s) => isEligible(s, applicant, need)).sort((a, b) => a.priority - b.priority);
}

export interface ApplicationRecord {
  schemeId: SchemeId;
  need: Need;
  lang: Lang;
  applicant: Applicant;
  form: ApplicationForm;
}

export type SubmitResult =
  | { ok: true; reference: string; submittedAt: string }
  | { ok: false; error: 'invalid_application' | 'not_eligible' | 'service_unavailable'; detail?: string };

export interface SubmitOptions {
  delayMs?: number;
  /** Injected for deterministic tests. */
  random?: () => number;
  /** Simulate an outage. */
  fail?: boolean;
  now?: () => Date;
}

function validateRecord(rec: ApplicationRecord): string | null {
  const { applicant: a, form: f } = rec;
  if (!a.relation) return 'relation';
  if (a.age === undefined || !Number.isInteger(a.age) || a.age < 18 || a.age > 110) return 'age';
  if (!a.stateCode) return 'state';
  if (!a.incomeBand) return 'income';
  if (!f.name || f.name.length < 2 || f.name.length > 60) return 'name';
  if (!f.village || f.village.length < 2 || f.village.length > 60) return 'village';
  if (!f.bank4 || !/^\d{4}$/.test(f.bank4)) return 'bank4';
  return null;
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export async function submitApplication(rec: ApplicationRecord, opts: SubmitOptions = {}): Promise<SubmitResult> {
  const { delayMs = 800, random = Math.random, fail = false, now = () => new Date() } = opts;
  if (delayMs > 0) await wait(delayMs);
  if (fail) return { ok: false, error: 'service_unavailable' };
  const invalid = validateRecord(rec);
  if (invalid) return { ok: false, error: 'invalid_application', detail: invalid };
  const scheme = SCHEMES.find((s) => s.id === rec.schemeId);
  if (!scheme || !isEligible(scheme, rec.applicant, rec.need)) return { ok: false, error: 'not_eligible' };
  const reference = String(100000 + Math.floor(random() * 900000));
  return { ok: true, reference, submittedAt: now().toISOString() };
}
