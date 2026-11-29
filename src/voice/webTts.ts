/**
 * Text-to-speech through the browser's speechSynthesis.
 *
 * Handles the known rough edges:
 * - Voices load asynchronously (`voiceschanged`), so `ready()` waits for them briefly.
 * - Chrome's online voices can stop mid-way on long text, so lines are split into
 *   sentences and spoken one by one, each with a watchdog in case `onend` never fires.
 * - Many machines have no Tamil (or Hindi) voice. Then the line is not spoken in a wrong
 *   voice; the controller shows it as a caption and waits long enough to read it.
 */
import { SPEECH_TAG, type Lang, type Utterance } from '../flow/types';
import type { TtsProvider } from './types';

export const SPEECH_RATE = 0.85;

/** Split into sentences on . ? ! । and keep each chunk short. */
export function splitSentences(text: string, maxLen = 180): string[] {
  const parts = text.match(/[^.?!।]+[.?!।]*/g)?.map((p) => p.trim()).filter(Boolean) ?? [];
  const out: string[] = [];
  for (const p of parts) {
    if (p.length <= maxLen) {
      out.push(p);
      continue;
    }
    // Long sentence (e.g. a summary): break on commas and semicolons.
    let buf = '';
    for (const piece of p.split(/(?<=[,;])\s*/)) {
      if (buf && (buf + piece).length > maxLen) {
        out.push(buf.trim());
        buf = '';
      }
      buf += `${piece} `;
    }
    if (buf.trim()) out.push(buf.trim());
  }
  return out.length > 0 ? out : [text];
}

/** How long a caption should stay when it cannot be spoken. */
export function readingTimeMs(text: string): number {
  return Math.min(7000, Math.max(1500, text.length * 60));
}

/** Rank voices: exact language tag first, natural/online voices before local ones. */
export function pickVoice(voices: readonly SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
  const tag = SPEECH_TAG[lang].toLowerCase();
  const base = tag.split('-')[0] ?? tag;
  const score = (v: SpeechSynthesisVoice): number => {
    const vl = v.lang.toLowerCase().replace('_', '-');
    let s = 0;
    if (vl === tag) s += 100;
    else if (vl.startsWith(`${base}-`) || vl === base) s += 50;
    else return -1;
    if (/natural|online|google/i.test(v.name)) s += 10;
    if (!v.localService) s += 2;
    return s;
  };
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of voices) {
    const s = score(v);
    if (s > bestScore) {
      best = v;
      bestScore = s;
    }
  }
  return bestScore >= 0 ? best : null;
}

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export class WebTts implements TtsProvider {
  readonly supported: boolean;
  private voices: SpeechSynthesisVoice[] = [];
  private generation = 0;
  private wake: (() => void) | null = null;
  private changeListeners = new Set<() => void>();

  constructor() {
    this.supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    if (this.supported) {
      this.loadVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => this.loadVoices());
    }
  }

  private loadVoices(): void {
    const next = window.speechSynthesis.getVoices();
    const changed = next.length !== this.voices.length;
    this.voices = next;
    if (changed) this.changeListeners.forEach((cb) => cb());
  }

  onVoicesChanged(cb: () => void): () => void {
    this.changeListeners.add(cb);
    return () => this.changeListeners.delete(cb);
  }

  /** Wait up to 3 s for voices: Edge's online voices arrive a few seconds after load. */
  async ready(): Promise<void> {
    if (!this.supported) return;
    for (let i = 0; i < 30 && this.voices.length === 0; i++) {
      await wait(100);
      this.loadVoices();
    }
  }

  hasVoice(lang: Lang): boolean {
    return this.supported && pickVoice(this.voices, lang) !== null;
  }

  voiceName(lang: Lang): string | null {
    return this.supported ? (pickVoice(this.voices, lang)?.name ?? null) : null;
  }

  cancel(): void {
    this.generation += 1;
    if (this.supported) window.speechSynthesis.cancel();
    this.wake?.();
    this.wake = null;
  }

  async speak(u: Utterance): Promise<void> {
    const gen = this.generation;
    const voice = this.supported ? pickVoice(this.voices, u.lang) : null;
    if (!voice) {
      await this.sleepUnlessCancelled(readingTimeMs(u.show), gen);
      return;
    }
    for (const sentence of splitSentences(u.speak)) {
      if (gen !== this.generation) return;
      await this.speakOne(sentence, voice, gen);
    }
  }

  private sleepUnlessCancelled(ms: number, gen: number): Promise<void> {
    return new Promise((resolve) => {
      const t = setTimeout(done, ms);
      function done(): void {
        clearTimeout(t);
        resolve();
      }
      if (gen === this.generation) this.wake = done;
      else done();
    });
  }

  private speakOne(text: string, voice: SpeechSynthesisVoice, gen: number): Promise<void> {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = SPEECH_RATE;
      let finished = false;
      const finish = (): void => {
        if (finished) return;
        finished = true;
        clearTimeout(watchdog);
        resolve();
      };
      // Chrome sometimes never fires onend; never let the conversation hang on it.
      const watchdog = setTimeout(finish, Math.max(4000, text.length * 150));
      utterance.onend = finish;
      utterance.onerror = finish;
      if (gen !== this.generation) {
        finish();
        return;
      }
      this.wake = finish;
      window.speechSynthesis.speak(utterance);
    });
  }
}
