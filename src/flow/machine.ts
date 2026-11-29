/**
 * The conversation brain: a pure state machine.
 *
 *   step(session, event) → { session, say, listen, effect }
 *
 * It never touches the microphone, speaker, timers or network. The controller feeds it
 * events (what was heard, silence, taps, submit results) and carries out what it returns
 * (speak these lines, listen or not, submit this record). That makes every conversation
 * reproducible in tests.
 *
 * Rules it enforces:
 * - Every value the user gives is read back and needs a clear "yes" before it is stored.
 * - Low-confidence speech is never accepted silently.
 * - At most 3 failed tries per question, 3 missed hearings in a row, 3 off-topic answers
 *   and 3 summary corrections; after that the case goes to a human with everything kept.
 * - "insaan / human / அதிகாரி" reaches a human from any step.
 */
import { matchSchemes, type ApplicationRecord, type SubmitResult } from '../api/mockApi';
import { schemeById } from '../data/schemes';
import type { Concept } from '../data/lexicon';
import { interpret, type Understanding } from './interpret';
import {
  docVars, phraseAge, phraseDigits, phraseGender, phraseIncome, phraseRelation, phraseScheme,
  phraseState, phraseSummary, phraseYesNo, utter, type PromptId, type Spoken, type Vars,
} from './prompts';
import type { Applicant, ApplicationForm, Gender, IncomeBand, Lang, Need, Relation, SchemeId, Utterance } from './types';
import { validateAge, validateBank4, validateName, validateVillage } from './validators';

/* ------------------------------------------------------------------ public types */

export type StateId =
  | 'IDLE' | 'LANG' | 'NEED' | 'WHO' | 'GENDER' | 'AGE' | 'STATE' | 'WIDOW' | 'LAND' | 'INCOME'
  | 'RESULT' | 'NAME' | 'VILLAGE' | 'BANK4' | 'SUMMARY' | 'SUMMARY_FIX' | 'SUBMITTING'
  | 'DONE' | 'FALLBACK' | 'END';

export type FieldState = 'WHO' | 'GENDER' | 'AGE' | 'STATE' | 'INCOME' | 'NAME' | 'VILLAGE' | 'BANK4';

export type PendingValue =
  | { field: 'WHO'; value: Relation }
  | { field: 'GENDER'; value: Gender }
  | { field: 'AGE'; value: number }
  | { field: 'STATE'; value: string }
  | { field: 'INCOME'; value: IncomeBand }
  | { field: 'NAME'; value: string }
  | { field: 'VILLAGE'; value: string }
  | { field: 'BANK4'; value: string };

export type HandoffReason = 'user_asked' | 'too_many_tries' | 'no_voice' | 'off_topic' | 'no_match' | 'submit_failed';

export interface LogEntry {
  turn: number;
  state: StateId;
  heard?: string;
  confidence?: number | null;
  said: string[];
}

export interface Session {
  state: StateId;
  lang: Lang;
  need: Need | null;
  applicant: Applicant;
  form: ApplicationForm;
  schemeId: SchemeId | null;
  pending: (PendingValue & { display: Spoken }) | null;
  /** Failed tries per question; reset when that question's value is stored. */
  retries: Partial<Record<StateId, number>>;
  /** Consecutive turns where nothing usable was heard. */
  misses: number;
  offTopic: number;
  summaryFixes: number;
  /** After fixing a field from the summary, go straight back to the summary. */
  returnToSummary: boolean;
  history: StateId[];
  paused: boolean;
  reference: string | null;
  handoffReason: HandoffReason | null;
  turn: number;
  log: LogEntry[];
}

export type TapAction = 'yes' | 'no' | 'human' | 'help' | 'back' | 'repeat' | 'resume';

export type MachineEvent =
  | { type: 'START' }
  | { type: 'HEARD'; text: string; confidence: number | null }
  | { type: 'SILENCE' }
  | { type: 'TAP'; action: TapAction }
  | { type: 'TAP_LANG'; lang: Lang }
  | { type: 'SUBMIT_RESULT'; result: SubmitResult };

export type Effect = { type: 'SUBMIT'; record: ApplicationRecord };

export interface Step {
  session: Session;
  say: Utterance[];
  listen: boolean;
  effect: Effect | null;
}

/* ------------------------------------------------------------------ policy constants */

export const MAX_TRIES = 3;
export const MAX_MISSES = 3;
export const MAX_OFF_TOPIC = 3;
export const MAX_SUMMARY_FIXES = 3;
/** Below this, speech counts as not heard. */
export const CONF_NOT_HEARD = 0.4;
/** Below this, a value is offered as a guess and a yes/no is not accepted. */
export const CONF_SURE = 0.6;
/** Used when the browser gives no usable confidence: always confirm, never "not heard". */
export const CONF_UNKNOWN = 0.7;

const LISTENING_STATES: ReadonlySet<StateId> = new Set<StateId>([
  'LANG', 'NEED', 'WHO', 'GENDER', 'AGE', 'STATE', 'WIDOW', 'LAND', 'INCOME',
  'RESULT', 'NAME', 'VILLAGE', 'BANK4', 'SUMMARY', 'SUMMARY_FIX',
]);

const FIELD_STATES: ReadonlySet<StateId> = new Set<StateId>(['WHO', 'GENDER', 'AGE', 'STATE', 'INCOME', 'NAME', 'VILLAGE', 'BANK4']);

/** The question each state asks. RESULT asks "shall we start?". */
const QUESTION: Partial<Record<StateId, PromptId>> = {
  NEED: 'NEED', WHO: 'WHO', GENDER: 'GENDER', AGE: 'AGE', STATE: 'STATE', WIDOW: 'WIDOW', LAND: 'LAND',
  INCOME: 'INCOME', RESULT: 'START', NAME: 'NAME', VILLAGE: 'VILLAGE', BANK4: 'BANK4', SUMMARY_FIX: 'SUMMARY_FIX',
};

/** Progress stages shown in the UI. */
export const STAGE_OF: Record<StateId, 0 | 1 | 2 | 3 | 4 | 5> = {
  IDLE: 0, LANG: 1, NEED: 1, WHO: 1, GENDER: 2, AGE: 2, STATE: 2, WIDOW: 2, LAND: 2, INCOME: 2,
  RESULT: 3, NAME: 4, VILLAGE: 4, BANK4: 4, SUMMARY: 5, SUMMARY_FIX: 5, SUBMITTING: 5, DONE: 5, FALLBACK: 0, END: 0,
};

export function initialSession(): Session {
  return {
    state: 'IDLE', lang: 'hi', need: null, applicant: {}, form: {}, schemeId: null, pending: null,
    retries: {}, misses: 0, offTopic: 0, summaryFixes: 0, returnToSummary: false, history: [],
    paused: false, reference: null, handoffReason: null, turn: 0, log: [],
  };
}

/** The record the mock API receives when the user confirms the summary. */
export function buildRecord(s: Session): ApplicationRecord | null {
  if (!s.schemeId || !s.need) return null;
  return { schemeId: s.schemeId, need: s.need, lang: s.lang, applicant: { ...s.applicant }, form: { ...s.form } };
}

/* ------------------------------------------------------------------ the step function */

interface Ctx {
  s: Session;
  out: Utterance[];
  effect: Effect | null;
}

const relOf = (s: Session): Relation => s.applicant.relation ?? 'self';

function say(c: Ctx, id: PromptId, vars?: Vars): void {
  c.out.push(utter(id, c.s.lang, { rel: relOf(c.s), ...(vars ? { vars } : {}) }));
}

/** Ask the current question again (or the pending confirmation). */
function ask(c: Ctx): void {
  const { s } = c;
  if (s.pending) {
    say(c, 'CONFIRM', { value: s.pending.display });
    return;
  }
  if (s.state === 'LANG') {
    c.out.push(utter('LANG_HI', 'hi'), utter('LANG_TA', 'ta'), utter('LANG_EN', 'en'));
    return;
  }
  if (s.state === 'SUMMARY') {
    say(c, 'SUMMARY', { fields: phraseSummary(s.form, s.lang) });
    return;
  }
  const q = QUESTION[s.state];
  if (q) say(c, q);
}

function go(c: Ctx, next: StateId): void {
  const { s } = c;
  if (s.state !== next && LISTENING_STATES.has(s.state) && s.state !== 'SUMMARY_FIX') s.history.push(s.state);
  s.state = next;
  s.pending = null;
}

function handoff(c: Ctx, reason: HandoffReason, announce = true): void {
  c.s.handoffReason = reason;
  go(c, 'FALLBACK');
  if (announce) say(c, 'HANDOFF');
}

function tooMany(c: Ctx): void {
  say(c, 'TOO_MANY_TRIES');
  handoff(c, 'too_many_tries');
}

/** Count a failed try on the current question; explain, then ask again or hand off. */
function fail(c: Ctx, explain: PromptId): void {
  const { s } = c;
  const n = (s.retries[s.state] ?? 0) + 1;
  s.retries[s.state] = n;
  if (n >= MAX_TRIES) {
    tooMany(c);
    return;
  }
  say(c, explain);
  ask(c);
}

function miss(c: Ctx, explain: 'NOHEAR' | 'NOISE'): void {
  const { s } = c;
  s.misses += 1;
  if (s.misses >= MAX_MISSES) {
    handoff(c, 'no_voice');
    return;
  }
  say(c, explain);
  ask(c);
}

/* ---------------- field parsing and storing */

type Parsed =
  | { ok: true; pv: PendingValue; display: Spoken; uncertain: boolean }
  | { ok: false; explain: PromptId };

function parseField(state: StateId, u: Understanding, s: Session): Parsed {
  const lang = s.lang;
  switch (state) {
    case 'WHO':
      return u.relation
        ? { ok: true, pv: { field: 'WHO', value: u.relation }, display: phraseRelation(u.relation, lang), uncertain: false }
        : { ok: false, explain: 'NOT_UNDERSTOOD' };
    case 'GENDER':
      return u.gender
        ? { ok: true, pv: { field: 'GENDER', value: u.gender }, display: phraseGender(u.gender, lang), uncertain: false }
        : { ok: false, explain: 'NOT_UNDERSTOOD' };
    case 'AGE': {
      const v = validateAge(u);
      if (v.ok) return { ok: true, pv: { field: 'AGE', value: v.value }, display: phraseAge(v.value, lang), uncertain: false };
      return { ok: false, explain: v.reason === 'age_range' ? 'INVALID_AGE' : 'NOT_UNDERSTOOD' };
    }
    case 'STATE':
      return u.state
        ? { ok: true, pv: { field: 'STATE', value: u.state.code }, display: phraseState(u.state.code, lang), uncertain: !u.state.exact }
        : { ok: false, explain: 'INVALID_STATE' };
    case 'INCOME':
      return u.income
        ? { ok: true, pv: { field: 'INCOME', value: u.income }, display: phraseIncome(u.income, lang), uncertain: false }
        : { ok: false, explain: 'INVALID_INCOME' };
    case 'NAME': {
      if (u.answer !== null && u.tokens.length <= 2) return { ok: false, explain: 'INVALID_NAME' };
      const v = validateName(u);
      return v.ok
        ? { ok: true, pv: { field: 'NAME', value: v.value }, display: { speak: v.value, show: v.value }, uncertain: false }
        : { ok: false, explain: 'INVALID_NAME' };
    }
    case 'VILLAGE': {
      if (u.answer !== null && u.tokens.length <= 2) return { ok: false, explain: 'INVALID_VILLAGE' };
      const v = validateVillage(u);
      return v.ok
        ? { ok: true, pv: { field: 'VILLAGE', value: v.value }, display: { speak: v.value, show: v.value }, uncertain: false }
        : { ok: false, explain: 'INVALID_VILLAGE' };
    }
    case 'BANK4': {
      const v = validateBank4(u);
      if (v.ok) return { ok: true, pv: { field: 'BANK4', value: v.value }, display: phraseDigits(v.value, lang), uncertain: false };
      return { ok: false, explain: v.reason === 'bank_too_many' ? 'INVALID_BANK4_MANY' : 'INVALID_BANK4_FEW' };
    }
    default:
      return { ok: false, explain: 'NOT_UNDERSTOOD' };
  }
}

function store(s: Session, pv: PendingValue): void {
  switch (pv.field) {
    case 'WHO':
      s.applicant.relation = pv.value;
      if (pv.value === 'father') s.applicant.gender = 'male';
      else if (pv.value === 'mother') s.applicant.gender = 'female';
      else delete s.applicant.gender;
      if (s.applicant.gender !== 'female') delete s.applicant.widow;
      break;
    case 'GENDER':
      s.applicant.gender = pv.value;
      if (pv.value !== 'female') delete s.applicant.widow;
      break;
    case 'AGE': s.applicant.age = pv.value; break;
    case 'STATE': s.applicant.stateCode = pv.value; break;
    case 'INCOME': s.applicant.incomeBand = pv.value; break;
    case 'NAME': s.form.name = pv.value; break;
    case 'VILLAGE': s.form.village = pv.value; break;
    case 'BANK4': s.form.bank4 = pv.value; break;
  }
}

function propose(c: Ctx, p: Extract<Parsed, { ok: true }>, confidence: number, isCorrection: boolean): void {
  const { s } = c;
  if (isCorrection) {
    const n = (s.retries[s.state] ?? 0) + 1;
    s.retries[s.state] = n;
    if (n >= MAX_TRIES) {
      tooMany(c);
      return;
    }
  }
  s.pending = { ...p.pv, display: p.display };
  say(c, p.uncertain || confidence < CONF_SURE ? 'GUESS' : 'CONFIRM', { value: p.display });
}

/* ---------------- moving forward */

function nextAfter(s: Session, state: StateId): StateId {
  switch (state) {
    case 'WHO': return s.applicant.relation === 'self' ? 'GENDER' : 'AGE';
    case 'GENDER': return 'AGE';
    case 'AGE': return 'STATE';
    case 'STATE': return s.applicant.gender === 'female' ? 'WIDOW' : 'LAND';
    case 'WIDOW': return 'LAND';
    case 'LAND': return 'INCOME';
    case 'INCOME': return 'RESULT';
    case 'NAME': return 'VILLAGE';
    case 'VILLAGE': return 'BANK4';
    case 'BANK4': return 'SUMMARY';
    default: return state;
  }
}

function enterResult(c: Ctx): void {
  const { s } = c;
  const matches = matchSchemes(s.applicant, s.need ?? 'pension');
  const best = matches[0];
  if (!best) {
    say(c, 'NO_MATCH');
    handoff(c, 'no_match', false);
    return;
  }
  s.schemeId = best.id;
  go(c, 'RESULT');
  say(c, 'RESULT', { scheme: phraseScheme(best.id, s.lang) });
  say(c, 'DOCS', docVars(schemeById(best.id).documents, s.lang));
  ask(c);
}

function enterSummary(c: Ctx): void {
  go(c, 'SUMMARY');
  ask(c);
}

function advance(c: Ctx): void {
  const { s } = c;
  const from = s.state;
  delete s.retries[from];
  if (s.returnToSummary && (from === 'NAME' || from === 'VILLAGE' || from === 'BANK4')) {
    s.returnToSummary = false;
    enterSummary(c);
    return;
  }
  const next = nextAfter(s, from);
  if (next === 'RESULT') return enterResult(c);
  if (next === 'SUMMARY') return enterSummary(c);
  go(c, next);
  ask(c);
}

/* ---------------- state handlers */

function chooseLanguage(c: Ctx, lang: Lang): void {
  c.s.lang = lang;
  say(c, 'LANG_SET');
}

function handleLang(c: Ctx, u: Understanding): void {
  const choice = u.langChoice ?? (u.need ? u.scriptLang : null);
  if (!choice) {
    const n = (c.s.retries.LANG ?? 0) + 1;
    c.s.retries.LANG = n;
    if (n < 2) {
      say(c, 'NOT_UNDERSTOOD');
      ask(c);
      return;
    }
    // After two tries, carry on in Hindi; the user can switch later by naming a language.
    chooseLanguage(c, 'hi');
  } else {
    chooseLanguage(c, choice);
  }
  say(c, 'GREET');
  say(c, 'CONSENT');
  go(c, 'NEED');
  if (u.need) {
    handleNeed(c, u);
    return;
  }
  ask(c);
}

function handleNeed(c: Ctx, u: Understanding): void {
  const { s } = c;
  if (!u.need) {
    s.offTopic += 1;
    if (s.offTopic >= MAX_OFF_TOPIC) {
      handoff(c, 'off_topic');
      return;
    }
    say(c, 'OFFTOPIC');
    say(c, 'NEED_HINT');
    return;
  }
  s.need = u.need;
  s.offTopic = 0;
  go(c, 'WHO');
  // "Mere pitaji ko pension chahiye" already says who it is for: confirm it straight away.
  if (u.relation === 'father' || u.relation === 'mother') {
    s.pending = { field: 'WHO', value: u.relation, display: phraseRelation(u.relation, s.lang) };
    say(c, 'CONFIRM', { value: s.pending.display });
    return;
  }
  ask(c);
}

function handleField(c: Ctx, u: Understanding, confidence: number): void {
  const { s } = c;
  if (s.pending) {
    const fresh = parseField(s.state, u, s);
    const sameAsPending = fresh.ok && JSON.stringify(fresh.pv) === JSON.stringify({ field: s.pending.field, value: s.pending.value });
    if (u.answer === 'yes' && confidence >= CONF_SURE) {
      store(s, s.pending);
      advance(c);
      return;
    }
    if (u.answer === 'no') {
      if (fresh.ok && !sameAsPending) {
        propose(c, fresh, confidence, true);
        return;
      }
      s.pending = null;
      fail(c, 'SAY_AGAIN');
      return;
    }
    if (u.answer === null && fresh.ok && !sameAsPending) {
      // The user simply said a different value instead of yes/no.
      propose(c, fresh, confidence, true);
      return;
    }
    if (u.answer === null && fresh.ok && sameAsPending && confidence >= CONF_SURE) {
      // Repeating the same value is taken as agreement.
      store(s, s.pending);
      advance(c);
      return;
    }
    say(c, 'YESNO_ONLY');
    ask(c);
    return;
  }
  const parsed = parseField(s.state, u, s);
  if (parsed.ok) {
    propose(c, parsed, confidence, false);
    return;
  }
  fail(c, parsed.explain);
}

function yesNo(u: Understanding, confidence: number): 'yes' | 'no' | null {
  if (confidence < CONF_SURE) return null;
  return u.answer === 'yes' || u.answer === 'no' ? u.answer : null;
}

function handleYesNoField(c: Ctx, u: Understanding, confidence: number, field: 'widow' | 'land'): void {
  const a = yesNo(u, confidence);
  if (!a) {
    fail(c, 'YESNO_ONLY');
    return;
  }
  const value = a === 'yes';
  c.s.applicant[field] = value;
  say(c, 'ACK', { value: phraseYesNo(field, value, c.s.lang) });
  advance(c);
}

function handleResult(c: Ctx, u: Understanding, confidence: number): void {
  const a = yesNo(u, confidence);
  if (a === 'yes') {
    go(c, 'NAME');
    ask(c);
    return;
  }
  if (a === 'no') {
    say(c, 'END_NO');
    go(c, 'END');
    return;
  }
  fail(c, 'YESNO_ONLY');
}

const FIELD_FROM_CONCEPT: ReadonlyArray<[Concept, FieldState]> = [
  ['FIELD_BANK', 'BANK4'], ['FIELD_VILLAGE', 'VILLAGE'], ['FIELD_NAME', 'NAME'],
];

function fieldNamed(u: Understanding): FieldState | null {
  for (const [concept, field] of FIELD_FROM_CONCEPT) if (u.concepts.has(concept)) return field;
  return null;
}

function correctField(c: Ctx, field: FieldState): void {
  const { s } = c;
  s.summaryFixes += 1;
  if (s.summaryFixes > MAX_SUMMARY_FIXES) {
    tooMany(c);
    return;
  }
  s.returnToSummary = true;
  go(c, field);
  ask(c);
}

function handleSummary(c: Ctx, u: Understanding, confidence: number): void {
  const { s } = c;
  const a = yesNo(u, confidence);
  if (a === 'yes') {
    const record = buildRecord(s);
    if (!record) {
      handoff(c, 'submit_failed');
      return;
    }
    go(c, 'SUBMITTING');
    say(c, 'SUBMITTING');
    c.effect = { type: 'SUBMIT', record };
    return;
  }
  if (a === 'no' || fieldNamed(u)) {
    const field = fieldNamed(u);
    if (field) {
      correctField(c, field);
      return;
    }
    go(c, 'SUMMARY_FIX');
    ask(c);
    return;
  }
  fail(c, 'YESNO_ONLY');
}

function handleSummaryFix(c: Ctx, u: Understanding): void {
  const field = fieldNamed(u);
  if (field) {
    correctField(c, field);
    return;
  }
  fail(c, 'NOT_UNDERSTOOD');
}

function goBack(c: Ctx): void {
  const { s } = c;
  if (s.pending) {
    s.pending = null;
    ask(c);
    return;
  }
  const prev = s.history.pop();
  if (!prev || prev === 'LANG') {
    ask(c);
    return;
  }
  s.state = prev;
  s.pending = null;
  s.returnToSummary = false;
  say(c, 'GOING_BACK');
  ask(c);
}

function handleHeard(c: Ctx, text: string, rawConfidence: number | null): void {
  const { s } = c;
  const confidence = rawConfidence ?? CONF_UNKNOWN;
  if (!LISTENING_STATES.has(s.state)) return;

  if (s.paused) {
    s.paused = false;
    ask(c);
    return;
  }

  const u = interpret(text);
  if (u.isEmpty || confidence < CONF_NOT_HEARD) {
    miss(c, u.isEmpty ? 'NOHEAR' : 'NOISE');
    return;
  }
  s.misses = 0;

  switch (u.command) {
    case 'human':
      handoff(c, 'user_asked');
      return;
    case 'help':
      say(c, 'HELP');
      if (s.state === 'NEED') say(c, 'NEED_HINT');
      ask(c);
      return;
    case 'wait':
      s.paused = true;
      say(c, 'PAUSED');
      return;
    case 'back':
      goBack(c);
      return;
    case 'repeat':
      ask(c);
      return;
    default:
      break;
  }

  // Switching language mid-way: a short utterance that is just a language name.
  if (s.state !== 'LANG' && u.langChoice && u.langChoice !== s.lang && u.state === null && u.tokens.length <= 2) {
    chooseLanguage(c, u.langChoice);
    ask(c);
    return;
  }

  switch (s.state) {
    case 'LANG': return handleLang(c, u);
    case 'NEED': return handleNeed(c, u);
    case 'WIDOW': return handleYesNoField(c, u, confidence, 'widow');
    case 'LAND': return handleYesNoField(c, u, confidence, 'land');
    case 'RESULT': return handleResult(c, u, confidence);
    case 'SUMMARY': return handleSummary(c, u, confidence);
    case 'SUMMARY_FIX': return handleSummaryFix(c, u);
    default:
      if (FIELD_STATES.has(s.state)) handleField(c, u, confidence);
  }
}

function handleSubmitResult(c: Ctx, result: SubmitResult): void {
  const { s } = c;
  if (s.state !== 'SUBMITTING') return;
  if (result.ok) {
    s.reference = result.reference;
    go(c, 'DONE');
    say(c, 'DONE', { ref: phraseDigits(result.reference, s.lang) });
    return;
  }
  say(c, 'SUBMIT_FAIL');
  handoff(c, 'submit_failed', false);
}

const TAP_TEXT: Record<'yes' | 'no' | 'human' | 'help' | 'back' | 'repeat', string> = {
  yes: 'yes', no: 'no', human: 'human', help: 'help', back: 'back', repeat: 'repeat',
};

export function step(prev: Session, event: MachineEvent): Step {
  const s = structuredClone(prev);
  const c: Ctx = { s, out: [], effect: null };
  s.turn += 1;
  let heard: string | undefined;
  let confidence: number | null | undefined;

  switch (event.type) {
    case 'START': {
      const fresh = initialSession();
      Object.assign(s, fresh, { turn: 1 });
      s.state = 'LANG';
      ask(c);
      break;
    }
    case 'HEARD':
      heard = event.text;
      confidence = event.confidence;
      handleHeard(c, event.text, event.confidence);
      break;
    case 'SILENCE':
      if (LISTENING_STATES.has(s.state) && !s.paused) miss(c, 'NOHEAR');
      break;
    case 'TAP':
      if (event.action === 'resume') {
        if (s.paused) {
          s.paused = false;
          ask(c);
        }
      } else {
        heard = `[tap] ${event.action}`;
        confidence = 1;
        handleHeard(c, TAP_TEXT[event.action], 1);
      }
      break;
    case 'TAP_LANG':
      heard = `[tap] ${event.lang}`;
      if (s.state === 'LANG') {
        handleLang(c, interpret(event.lang === 'hi' ? 'hindi' : event.lang === 'ta' ? 'tamil' : 'english'));
      } else if (LISTENING_STATES.has(s.state)) {
        chooseLanguage(c, event.lang);
        ask(c);
      }
      break;
    case 'SUBMIT_RESULT':
      handleSubmitResult(c, event.result);
      break;
  }

  const entry: LogEntry = { turn: s.turn, state: s.state, said: c.out.map((u) => u.show) };
  if (heard !== undefined) entry.heard = heard;
  if (confidence !== undefined) entry.confidence = confidence;
  s.log = [...s.log, entry].slice(-40);

  return {
    session: s,
    say: c.out,
    listen: LISTENING_STATES.has(s.state) && !s.paused,
    effect: c.effect,
  };
}
