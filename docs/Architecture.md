# Architecture — Saathi

## Shape
Client-only web app. Speech in through the browser, a **pure state machine** decides every reply, a **mock API** stands in for the government service. All browser APIs sit behind adapters so a better speech engine (BHASHINI / VoicERA) can replace them without touching the flow.

```
User ──speech──> STT adapter ──Heard──> Interpreter ──Event──> State machine (pure) <──> Mock API
User <──audio─── TTS adapter <──text─── Prompt library <──Say── State machine ──> Captions UI
```

## Tech stack
| Layer | Choice |
|---|---|
| App | Vite + React + TypeScript (strict) |
| Speech to text | Web Speech API `SpeechRecognition`, `hi-IN` / `ta-IN` / `en-IN` |
| Text to speech | `speechSynthesis`, rate 0.85, native-script text |
| State | One pure reducer, no state library |
| Data | Local JSON/TS modules (schemes, lexicon, states) |
| Tests | Vitest, scripted conversations with fake speech |
| Serve | Docker multi-stage: Node build → nginx on port 3000 |
| CI | GitHub Actions: verify job (audit, typecheck, test, build) then docker job (compose up, port 3000 smoke test) |
| Fonts | Self-hosted Noto Sans, Noto Sans Devanagari, Noto Sans Tamil (@fontsource) |

## Folder structure
```
src/
  main.tsx, App.tsx, styles.css
  voice/   speech.ts (STT adapter), tts.ts (TTS adapter), types.ts
  flow/    types.ts, machine.ts, prompts.ts, interpret.ts, numbers.ts, validators.ts
  data/    schemes.ts, lexicon.ts, states.ts
  api/     mockApi.ts
  ui/      MicButton.tsx, Captions.tsx, Progress.tsx, FallbackScreen.tsx, TapControls.tsx, DebugPanel.tsx
tests/     unit + scripted conversation tests
docs/      PRD, Architecture, rules, design, task, memory
```

## Key decision: native script
Chrome returns Hindi in Devanagari and Tamil in Tamil script, and often digits for numbers ("76 साल"). TTS voices read native script far better than romanised text. So:
- Prompts are stored in native script (Devanagari, Tamil, English).
- The lexicon holds every concept in three forms: native script, romanised, English.
- Number parsing accepts digits, Hindi/Tamil number words in native script and romanised forms, and digit-by-digit speech.

## Turn loop
1. TTS speaks the prompt for the current state (recognition is stopped while speaking).
2. STT listens, 6 s silence limit.
3. Interpreter normalises text → Event (`HEARD` with intents/values, `SILENCE`, `COMMAND`).
4. Reducer returns `{ session, say[], listen }`.
5. UI mirrors captions; back to 1. User speech interrupts TTS immediately.

## State machine
States: LANG, NEED, WHO, GENDER (only when the applicant is the speaker), AGE, STATE, WIDOW, LAND, INCOME, RESULT, NAME, VILLAGE, BANK4, SUMMARY, DONE, FALLBACK, END.
A value is first held as `pending` and only stored after a yes. Retries are counted per field.

## Failure policy
| Case | Rule |
|---|---|
| Silence | 6 s → "please say again"; 2 misses → offer call back → FALLBACK |
| Confidence < 0.4 | treated as not heard |
| 0.4–0.8 | candidate; confirm with yes/no |
| ≥ 0.8 | still read back (read-back is mandatory) |
| No usable confidence from browser | treat as 0.6–0.8 |
| Corrections | max 3 per field → FALLBACK with data kept |
| Off-topic | "I can only help with pensions", repeat; 3 in a row → FALLBACK |
| Mixed language | accept all three languages' words; reply in locked language |
| Mic blocked / unsupported | tap-only yes/no mode, trilingual message |

## Mock API
- `matchSchemes(applicant)` → schemes whose mock rules pass, best first.
- `submitApplication(session)` → resolves after a short delay with a 6-digit reference.
Scheme rules are placeholders, not real policy.
