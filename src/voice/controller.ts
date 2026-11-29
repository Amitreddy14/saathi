/**
 * ConversationController — runs the turn loop:
 *
 *   speak Saathi's lines → (submit if asked) → listen → feed what was heard to the machine → repeat
 *
 * Framework-free: React subscribes to snapshots (useConversation.ts), tests drive it with
 * fake speech and TTS. Every async continuation checks a run id, so a tap or an
 * interruption cleanly cancels whatever was in flight.
 */
import type { ApplicationRecord, SubmitResult } from '../api/mockApi';
import { initialSession, step, type MachineEvent, type Session, type TapAction } from '../flow/machine';
import { LANGS, type Lang, type Utterance } from '../flow/types';
import type { ListenErrorCode, SpeechProvider, TtsProvider } from './types';

export type Phase = 'idle' | 'speaking' | 'listening' | 'thinking' | 'paused' | 'finished';
export type InputMode = 'voice' | 'tap';
export type Notice = ListenErrorCode | 'no-voice-for-language';

export interface Snapshot {
  session: Session;
  phase: Phase;
  mode: InputMode;
  /** The line Saathi is saying (or last said). */
  saathi: Utterance | null;
  /** What Saathi heard: live while listening, final afterwards. */
  heard: { text: string; final: boolean } | null;
  notice: Notice | null;
  voices: Record<Lang, boolean>;
}

export interface ControllerDeps {
  speech: SpeechProvider;
  tts: TtsProvider;
  submit: (record: ApplicationRecord) => Promise<SubmitResult>;
  silenceMs: number;
  maxTurnMs: number;
}

const TERMINAL = new Set(['DONE', 'FALLBACK', 'END']);
const FATAL_FOR_VOICE: ReadonlySet<ListenErrorCode> = new Set<ListenErrorCode>(['not-allowed', 'no-microphone', 'unsupported']);

export class ConversationController {
  private snap: Snapshot;
  private listeners = new Set<() => void>();
  private runId = 0;
  private pendingListen = false;

  constructor(private readonly deps: ControllerDeps) {
    this.snap = {
      session: initialSession(),
      phase: 'idle',
      mode: deps.speech.supported ? 'voice' : 'tap',
      saathi: null,
      heard: null,
      notice: deps.speech.supported ? null : 'unsupported',
      voices: { hi: false, ta: false, en: false },
    };
    deps.tts.onVoicesChanged(() => this.refreshVoices());
  }

  /** Voices can arrive late (Edge), so availability is re-read, never cached once. */
  private refreshVoices(): void {
    const voices = Object.fromEntries(LANGS.map((l) => [l, this.deps.tts.hasVoice(l)])) as Record<Lang, boolean>;
    const same = LANGS.every((l) => voices[l] === this.snap.voices[l]);
    if (same) return;
    const line = this.snap.saathi;
    const clearNotice = this.snap.notice === 'no-voice-for-language' && line !== null && voices[line.lang];
    this.set(clearNotice ? { voices, notice: null } : { voices });
  }

  voiceNames(): Record<Lang, string | null> {
    return Object.fromEntries(LANGS.map((l) => [l, this.deps.tts.voiceName(l)])) as Record<Lang, string | null>;
  }

  /* ---------------- store API (for useSyncExternalStore) */

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = (): Snapshot => this.snap;

  private set(patch: Partial<Snapshot>): void {
    this.snap = { ...this.snap, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  /* ---------------- user actions */

  /** Must be called from a click: browsers only allow speech after a user gesture. */
  async start(): Promise<void> {
    await this.deps.tts.ready();
    this.refreshVoices();
    this.set({ heard: null });
    await this.dispatch({ type: 'START' });
  }

  tap(action: TapAction): Promise<void> {
    return this.dispatch({ type: 'TAP', action });
  }

  tapLanguage(lang: Lang): Promise<void> {
    return this.dispatch({ type: 'TAP_LANG', lang });
  }

  /** Typed answer (tap mode, or no microphone). Treated as certain. */
  typeAnswer(text: string): Promise<void> {
    const clean = text.trim().slice(0, 200);
    if (!clean) return Promise.resolve();
    this.set({ heard: { text: clean, final: true } });
    return this.dispatch({ type: 'HEARD', text: clean, confidence: 1 });
  }

  /** Mic button while Saathi is talking: stop talking and listen now. */
  interrupt(): void {
    const id = ++this.runId;
    this.deps.tts.cancel();
    void this.listenIfWanted(id);
  }

  /** Mic button in tap mode or after an error: try the microphone again. */
  retryVoice(): void {
    if (!this.deps.speech.supported) return;
    this.set({ mode: 'voice', notice: null });
    const id = ++this.runId;
    void this.listenIfWanted(id);
  }

  /** Stop everything (e.g. page hidden or unmounted). */
  stop(): void {
    this.runId += 1;
    this.deps.speech.cancel();
    this.deps.tts.cancel();
    if (this.snap.phase === 'speaking' || this.snap.phase === 'listening') this.set({ phase: 'idle' });
  }

  restart(): Promise<void> {
    this.stop();
    return this.start();
  }

  /* ---------------- the turn loop */

  private async dispatch(event: MachineEvent): Promise<void> {
    const id = ++this.runId;
    this.deps.speech.cancel();
    this.deps.tts.cancel();

    const result = step(this.snap.session, event);
    this.set({ session: result.session });
    this.pendingListen = result.listen;

    this.refreshVoices();
    const missingVoice = result.say.some((u) => !this.snap.voices[u.lang]);
    if (missingVoice && this.snap.notice === null) this.set({ notice: 'no-voice-for-language' });
    else if (!missingVoice && this.snap.notice === 'no-voice-for-language') this.set({ notice: null });

    for (const line of result.say) {
      if (id !== this.runId) return;
      this.set({ phase: 'speaking', saathi: line });
      await this.deps.tts.speak(line);
    }
    if (id !== this.runId) return;

    if (result.effect?.type === 'SUBMIT') {
      this.set({ phase: 'thinking' });
      let submitted: SubmitResult;
      try {
        submitted = await this.deps.submit(result.effect.record);
      } catch {
        submitted = { ok: false, error: 'service_unavailable' };
      }
      if (id !== this.runId) return;
      await this.dispatch({ type: 'SUBMIT_RESULT', result: submitted });
      return;
    }

    await this.listenIfWanted(id);
  }

  private async listenIfWanted(id: number): Promise<void> {
    const s = this.snap.session;
    if (TERMINAL.has(s.state)) {
      this.set({ phase: 'finished' });
      return;
    }
    if (s.paused) {
      this.set({ phase: 'paused' });
      return;
    }
    if (!this.pendingListen || this.snap.mode === 'tap') {
      this.set({ phase: 'idle' });
      return;
    }

    this.set({ phase: 'listening', heard: null });
    // The language menu is heard in Hindi: "हिंदी", "तमिल", "इंग्लिश" all transcribe well.
    const lang: Lang = s.state === 'LANG' ? 'hi' : s.lang;
    const res = await this.deps.speech.listen({
      lang,
      silenceMs: this.deps.silenceMs,
      maxMs: this.deps.maxTurnMs,
      onInterim: (text) => {
        if (id === this.runId) this.set({ heard: { text, final: false } });
      },
    });
    if (id !== this.runId) return;

    switch (res.kind) {
      case 'heard':
        this.set({ heard: { text: res.text, final: true }, phase: 'thinking' });
        await this.dispatch({ type: 'HEARD', text: res.text, confidence: res.confidence });
        return;
      case 'silence':
        await this.dispatch({ type: 'SILENCE' });
        return;
      case 'cancelled':
        this.set({ phase: 'idle' });
        return;
      case 'error':
        this.set({
          notice: res.code,
          mode: FATAL_FOR_VOICE.has(res.code) || res.code === 'network' ? 'tap' : this.snap.mode,
          phase: 'idle',
        });
        return;
    }
  }
}
