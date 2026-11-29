/**
 * Minimal typings for the Web Speech recognition API (not in TypeScript's DOM lib).
 * Chrome and Edge expose it as `webkitSpeechRecognition`.
 */
interface SaathiSpeechAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SaathiSpeechResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SaathiSpeechAlternative;
}

interface SaathiSpeechResultList {
  readonly length: number;
  [index: number]: SaathiSpeechResult;
}

interface SaathiSpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SaathiSpeechResultList;
}

interface SaathiSpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SaathiSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SaathiSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: SaathiSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SaathiSpeechRecognitionCtor = new () => SaathiSpeechRecognition;

interface Window {
  SpeechRecognition?: SaathiSpeechRecognitionCtor;
  webkitSpeechRecognition?: SaathiSpeechRecognitionCtor;
}
