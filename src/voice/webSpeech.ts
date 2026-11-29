/**
 * Speech-to-text through the browser's Web Speech API (Chrome, Edge).
 *
 * One `listen()` call = one turn. It resolves with what was heard, `silence` if nobody
 * spoke within `silenceMs`, `cancelled` if the controller stopped it, or a mapped error.
 * Chrome reports confidence 0 when it has none; that is passed on as null so the state
 * machine treats it as "unknown" and always confirms.
 */
import { SPEECH_TAG } from '../flow/types';
import type { ListenErrorCode, ListenOptions, ListenResult, SpeechProvider } from './types';

function recognitionCtor(): SaathiSpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

const ERROR_MAP: Record<string, ListenErrorCode | 'silence' | 'cancelled'> = {
  'no-speech': 'silence',
  aborted: 'cancelled',
  'not-allowed': 'not-allowed',
  'service-not-allowed': 'not-allowed',
  'audio-capture': 'no-microphone',
  network: 'network',
  'language-not-supported': 'unsupported',
};

export class WebSpeechRecognizer implements SpeechProvider {
  readonly supported: boolean;
  private stopCurrent: (() => void) | null = null;

  constructor() {
    this.supported = recognitionCtor() !== null;
  }

  cancel(): void {
    this.stopCurrent?.();
  }

  listen(opts: ListenOptions): Promise<ListenResult> {
    this.cancel();
    const Ctor = recognitionCtor();
    if (!Ctor) return Promise.resolve({ kind: 'error', code: 'unsupported' });

    return new Promise<ListenResult>((resolve) => {
      const rec = new Ctor();
      rec.lang = SPEECH_TAG[opts.lang];
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      let settled = false;
      let speechStarted = false;
      let finalText = '';
      let finalConfidence: number | null = null;
      let interimText = '';

      const finish = (result: ListenResult): void => {
        if (settled) return;
        settled = true;
        clearTimeout(silenceTimer);
        clearTimeout(maxTimer);
        this.stopCurrent = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.onspeechstart = null;
        try {
          rec.abort();
        } catch {
          /* already stopped */
        }
        resolve(result);
      };

      const bestResult = (): ListenResult => {
        if (finalText.trim()) return { kind: 'heard', text: finalText.trim(), confidence: finalConfidence };
        if (interimText.trim()) return { kind: 'heard', text: interimText.trim(), confidence: null };
        return { kind: 'silence' };
      };

      const silenceTimer = setTimeout(() => {
        if (!speechStarted) finish({ kind: 'silence' });
      }, opts.silenceMs);
      const maxTimer = setTimeout(() => finish(bestResult()), opts.maxMs);

      this.stopCurrent = () => finish({ kind: 'cancelled' });

      rec.onspeechstart = () => {
        speechStarted = true;
        opts.onSpeechStart?.();
      };

      rec.onresult = (ev) => {
        speechStarted = true;
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const result = ev.results[i];
          const alt = result?.[0];
          if (!result || !alt) continue;
          if (result.isFinal) {
            finalText += ` ${alt.transcript}`;
            finalConfidence = alt.confidence > 0 ? alt.confidence : null;
          } else {
            interim += alt.transcript;
          }
        }
        interimText = interim;
        opts.onInterim?.(`${finalText} ${interim}`.trim());
      };

      rec.onerror = (ev) => {
        const mapped = ERROR_MAP[ev.error] ?? 'unknown';
        if (mapped === 'silence') finish(bestResult());
        else if (mapped === 'cancelled') finish({ kind: 'cancelled' });
        else finish({ kind: 'error', code: mapped, detail: ev.error });
      };

      rec.onend = () => finish(bestResult());

      try {
        rec.start();
      } catch (err) {
        finish({ kind: 'error', code: 'unknown', detail: err instanceof Error ? err.message : String(err) });
      }
    });
  }
}
