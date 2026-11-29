/**
 * The voice turn loop with fake microphone and speaker. Proves the controller speaks,
 * listens, submits and recovers from errors without any browser.
 */
import { describe, expect, it } from 'vitest';
import { submitApplication } from '../src/api/mockApi';
import type { Lang, Utterance } from '../src/flow/types';
import { ConversationController } from '../src/voice/controller';
import type { ListenOptions, ListenResult, SpeechProvider, TtsProvider } from '../src/voice/types';
import { pickVoice, readingTimeMs, splitSentences } from '../src/voice/webTts';

class FakeSpeech implements SpeechProvider {
  supported = true;
  listens: ListenOptions[] = [];
  constructor(private queue: ListenResult[]) {}
  async listen(opts: ListenOptions): Promise<ListenResult> {
    this.listens.push(opts);
    const next = this.queue.shift();
    if (next?.kind === 'heard') opts.onInterim?.(next.text);
    return next ?? { kind: 'cancelled' };
  }
  cancel(): void {}
}

class FakeTts implements TtsProvider {
  supported = true;
  spoken: Utterance[] = [];
  private listeners = new Set<() => void>();
  constructor(public voices: Record<Lang, boolean> = { hi: true, ta: false, en: true }) {}
  async ready(): Promise<void> {}
  hasVoice(lang: Lang): boolean {
    return this.voices[lang];
  }
  voiceName(lang: Lang): string | null {
    return this.voices[lang] ? `Fake ${lang}` : null;
  }
  onVoicesChanged(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
  /** Simulate Edge loading its online voices late. */
  loadLate(voices: Record<Lang, boolean>): void {
    this.voices = voices;
    this.listeners.forEach((cb) => cb());
  }
  async speak(u: Utterance): Promise<void> {
    this.spoken.push(u);
  }
  cancel(): void {}
}

const heard = (text: string, confidence: number | null = 0.9): ListenResult => ({ kind: 'heard', text, confidence });

function make(queue: ListenResult[], voices?: Record<Lang, boolean>) {
  const speech = new FakeSpeech(queue);
  const tts = new FakeTts(voices);
  const controller = new ConversationController({
    speech,
    tts,
    submit: (r) => submitApplication(r, { delayMs: 0, random: () => 0.5 }),
    silenceMs: 6000,
    maxTurnMs: 15000,
  });
  return { speech, tts, controller };
}

describe('ConversationController', () => {
  it('runs a full Hindi conversation by voice alone', async () => {
    const { controller, tts, speech } = make([
      heard('हिंदी'), heard('मेरे पिताजी को पेंशन चाहिए'), heard('हां'),
      heard('76 साल'), heard('हां'), heard('उत्तर प्रदेश'), heard('हां'), heard('नहीं'),
      heard('पचास हजार से कम'), heard('हां'), heard('हां'),
      heard('रामलाल'), heard('हां'), heard('रामपुर'), heard('हां'), heard('4 5 2 1'), heard('हां'), heard('हां'),
    ]);
    await controller.start();
    const snap = controller.getSnapshot();
    expect(snap.session.state).toBe('DONE');
    expect(snap.session.reference).toBe('550000');
    expect(snap.phase).toBe('finished');
    expect(tts.spoken.at(-1)?.show).toContain('5 5 0 0 0 0');
    // The language menu is heard in Hindi; the rest in the chosen language.
    expect(speech.listens[0]?.lang).toBe('hi');
    expect(speech.listens[0]?.silenceMs).toBe(6000);
  });

  it('speaks the language menu in each language', async () => {
    const { controller, tts } = make([]);
    await controller.start();
    expect(tts.spoken.map((u) => u.lang)).toEqual(['hi', 'ta', 'en']);
  });

  it('flags a missing voice (no Tamil voice) but keeps going', async () => {
    const { controller } = make([heard('तमिल')]);
    await controller.start();
    const snap = controller.getSnapshot();
    expect(snap.voices.ta).toBe(false);
    expect(snap.notice).toBe('no-voice-for-language');
    expect(snap.session.lang).toBe('ta');
    expect(snap.session.state).toBe('NEED');
  });

  it('voices that load late (Edge) update the snapshot and clear the notice', async () => {
    const { controller, tts } = make([heard('तमिल')], { hi: false, ta: false, en: false });
    await controller.start();
    expect(controller.getSnapshot().notice).toBe('no-voice-for-language');
    tts.loadLate({ hi: true, ta: true, en: true });
    const snap = controller.getSnapshot();
    expect(snap.voices).toEqual({ hi: true, ta: true, en: true });
    expect(snap.notice).toBeNull();
    expect(controller.voiceNames().ta).toBe('Fake ta');
  });

  it('turns silence into the machine SILENCE event', async () => {
    const { controller } = make([heard('हिंदी'), { kind: 'silence' }, { kind: 'silence' }, { kind: 'silence' }]);
    await controller.start();
    expect(controller.getSnapshot().session.handoffReason).toBe('no_voice');
  });

  it('microphone permission denied → tap mode with a notice, and typing still works', async () => {
    const { controller } = make([{ kind: 'error', code: 'not-allowed' }]);
    await controller.start();
    let snap = controller.getSnapshot();
    expect(snap.mode).toBe('tap');
    expect(snap.notice).toBe('not-allowed');
    expect(snap.phase).toBe('idle');
    await controller.tapLanguage('en');
    await controller.typeAnswer('pension for my father');
    snap = controller.getSnapshot();
    expect(snap.session.state).toBe('WHO');
    expect(snap.session.pending).toMatchObject({ field: 'WHO', value: 'father' });
  });

  it('network error falls back to tap mode; retryVoice listens again', async () => {
    const { controller, speech } = make([{ kind: 'error', code: 'network' }, heard('english')]);
    await controller.start();
    expect(controller.getSnapshot().mode).toBe('tap');
    controller.retryVoice();
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    expect(speech.listens.length).toBeGreaterThanOrEqual(2);
    expect(controller.getSnapshot().session.lang).toBe('en');
  });

  it('shows what was heard while Saathi replies, and clears it when listening again', async () => {
    const { controller } = make([heard('english')]);
    const seen: Array<{ phase: string; heard: unknown }> = [];
    controller.subscribe(() => {
      const s = controller.getSnapshot();
      seen.push({ phase: s.phase, heard: s.heard });
    });
    await controller.start();
    expect(seen).toContainEqual({ phase: 'speaking', heard: { text: 'english', final: true } });
    expect(seen.at(-1)?.heard).toBeNull();
  });

  it('a submit that throws becomes a human handover, not a crash', async () => {
    const speech = new FakeSpeech([
      heard('english'), heard('pension for my father'), heard('yes'), heard('76'), heard('yes'), heard('UP'), heard('yes'),
      heard('no'), heard('forty thousand'), heard('yes'), heard('yes'), heard('Ramlal'), heard('yes'), heard('Rampur'),
      heard('yes'), heard('4521'), heard('yes'), heard('yes'),
    ]);
    const controller = new ConversationController({
      speech, tts: new FakeTts(), submit: () => Promise.reject(new Error('boom')), silenceMs: 6000, maxTurnMs: 15000,
    });
    await controller.start();
    expect(controller.getSnapshot().session.handoffReason).toBe('submit_failed');
  });

  it('pause stops listening until resume', async () => {
    const { controller, speech } = make([heard('हिंदी'), heard('रुको')]);
    await controller.start();
    expect(controller.getSnapshot().phase).toBe('paused');
    const before = speech.listens.length;
    await controller.tap('resume');
    expect(speech.listens.length).toBe(before + 1);
  });
});

describe('TTS helpers', () => {
  it('splits long lines into sentences, including the Hindi danda', () => {
    expect(splitSentences('नमस्ते, मैं साथी हूं। मैं मदद करूंगा।')).toEqual(['नमस्ते, मैं साथी हूं।', 'मैं मदद करूंगा।']);
    expect(splitSentences('One. Two? Three!')).toEqual(['One.', 'Two?', 'Three!']);
    const long = `Name: ${'a'.repeat(100)}, Village: ${'b'.repeat(100)}.`;
    expect(splitSentences(long).every((p) => p.length <= 180)).toBe(true);
  });

  it('gives captions time to be read when there is no voice', () => {
    expect(readingTimeMs('hi')).toBe(1500);
    expect(readingTimeMs('x'.repeat(1000))).toBe(7000);
  });

  it('prefers an exact-language natural voice', () => {
    const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice;
    const voices = [v('Microsoft Heera', 'en-IN'), v('Google हिन्दी', 'hi-IN', false), v('Microsoft Valluvar Online (Natural)', 'ta-IN', false), v('Google US English', 'en-US', false)];
    expect(pickVoice(voices, 'hi')?.name).toBe('Google हिन्दी');
    expect(pickVoice(voices, 'ta')?.name).toBe('Microsoft Valluvar Online (Natural)');
    expect(pickVoice(voices, 'en')?.name).toBe('Microsoft Heera');
    expect(pickVoice([v('Google US English', 'en-US', false)], 'ta')).toBeNull();
  });
});
