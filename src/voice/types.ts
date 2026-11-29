/**
 * Adapter contracts for speech in and speech out. The browser implementations live in
 * webSpeech.ts / webTts.ts; tests use fakes; a future BHASHINI or VoicERA adapter only
 * has to implement these two interfaces.
 */
import type { Lang, Utterance } from '../flow/types';

export type ListenErrorCode = 'not-allowed' | 'no-microphone' | 'network' | 'unsupported' | 'unknown';

export type ListenResult =
  | { kind: 'heard'; text: string; confidence: number | null }
  | { kind: 'silence' }
  | { kind: 'cancelled' }
  | { kind: 'error'; code: ListenErrorCode; detail?: string };

export interface ListenOptions {
  lang: Lang;
  /** Give up with `silence` if no speech starts within this time. */
  silenceMs: number;
  /** Hard stop for one turn, even if the user keeps talking. */
  maxMs: number;
  onInterim?: (text: string) => void;
  onSpeechStart?: () => void;
}

export interface SpeechProvider {
  readonly supported: boolean;
  listen(opts: ListenOptions): Promise<ListenResult>;
  cancel(): void;
}

export interface TtsProvider {
  readonly supported: boolean;
  /** Resolves when voices are loaded (or after a short timeout). */
  ready(): Promise<void>;
  hasVoice(lang: Lang): boolean;
  /** Name of the voice that would be used, for the debug panel. */
  voiceName(lang: Lang): string | null;
  /** Called when the browser finishes loading voices (Edge loads them late). Returns unsubscribe. */
  onVoicesChanged(cb: () => void): () => void;
  /** Resolves when the line has been spoken, or cancelled. Never rejects. */
  speak(u: Utterance): Promise<void>;
  cancel(): void;
}
