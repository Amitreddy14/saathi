# memory.md — running log

## 2026-11-29 — Phase 0 started
- Decision: client-only app (Vite + React + TS) served by nginx in Docker on port 3000. No backend needed for one mock flow; no keys needed.
- Decision: prompts in native script (Devanagari, Tamil) because Chrome's recognizer returns native script and TTS voices read it better than romanised text. Lexicon keeps native + romanised + English forms.
- Decision: fonts self-hosted via @fontsource so Devanagari and Tamil render offline and CSP stays `font-src 'self'`.
- Known limit: Web Speech recognition works in Chrome and Edge, not Firefox. A Tamil TTS voice may be missing on some Windows machines; the app must fall back to captions + an available voice.
- Known limit: Tamil prompt text needs a native-speaker check before any real use.
- Scheme rules are placeholders, not real government rules.

## 2026-11-29 — Phase 0 done
- Toolchain: Vite 8, React 19, TypeScript 7 (strict + noUncheckedIndexedAccess), Vitest 5. Vitest config kept in its own `vitest.config.ts` (Vite 8's config type rejects a `test` key).
- Docker: node:22-alpine build → nginx:1.27-alpine on port 3000, `/healthz` endpoint, security headers incl. CSP and `Permissions-Policy: microphone=(self)`.
- Note: the AI build workspace cannot delete files in the project folder, so its check builds go to a scratch folder. On Amit's machine `npm run build` works normally.

## 2026-11-29 — CI added
- GitHub Actions `ci.yml`: job `verify` (npm ci, npm audit high, typecheck, test, build) → job `docker` (compose up with no .env, wait for /healthz on 3000, assert app HTML not a default page, SPA fallback, security headers).
- The docker job doubles as the check for the judges' start rules, so a red CI means the submission would fail.
- Dependabot weekly for npm, actions, docker. `.gitattributes` forces LF so Windows commits don't put CRLF into nginx.conf.
- Assumed GitHub repo name `Amitreddy14/saathi` for the README badge; change it if the repo is named differently.

## 2026-11-29 — Phase 1 done (pure logic)
- `text.ts`: normaliser (NFC, Hindi nukta removed, chandrabindu → anusvara, Indic digits → ASCII, Indian digit grouping removed) + phonetic key for romanised words (keeps aa and h so saat=7 and saath=60 stay apart).
- `numbers.ts`: Hindi 0–100 full table (Devanagari + romanised variants), Tamil units/teens/tens with compound parsing by unit markers (எழுபத்தாறு = 76), English, multipliers (hazaar, lakh, crore, ஆயிரம், லட்சம்), fractions (डेढ़, ढाई, साढ़े, ஒன்றரை), double/triple for digit strings. Words ↔ number round-trip tested for 18–110 in all three languages.
- Correction to the Round 1 report: "achhattar" is not standard Hindi for 76; the word is छिहत्तर (chhihattar). Not added as a variant.
- `interpret.ts`: one Understanding per utterance — yes/no/ambiguous, commands (human always wins; wait/back/repeat only in short utterances; help only when no other content), need, relation (parent beats self), gender, language choice, script language, numbers, digit string, income band, state.
- Income reading: range borrows multiplier ("ek se do lakh"), monthly × 12, below/above comparatives, "no income" → lowest band, bare small numbers rejected as ambiguous.
- States: 36 states/UTs in en/hi/ta + aliases; exact window match (longest wins), Tamil/Hindi case-ending tolerance, fuzzy Levenshtein match flagged `exact:false` (always confirmed).
- Privacy: bank validator refuses more than 4 digits instead of truncating, so the full account number is never stored.
- Mock API re-validates every field and re-checks eligibility server-side.
- Design refinement: yes/no answers (widow, land) are echoed back ("Okay: no land") rather than re-confirmed with a second yes/no; the user can say "back" to change them. Every other value is confirmed.
- New state GENDER asked only when the applicant is the speaker (needed for the widow scheme).
- Large files are written in the AI workspace and copied into the project (a shell command has a size limit).

## 2026-11-29 — Phase 2 done (state machine)
- `machine.ts`: pure `step(session, event)`; 20 states incl. IDLE, SUMMARY_FIX, SUBMITTING, END. Session is deep-cloned per step, so callers never see mutation.
- Confidence: <0.4 not heard; 0.4–0.6 offered as a guess and yes/no not accepted; missing confidence treated as 0.7 (always confirm).
- Limits: 3 tries per question, 3 consecutive misses, 3 off-topic in NEED, 3 summary fixes → FALLBACK with all data kept and a reason code.
- Confirmation UX: "no + new value" replaces the pending value; a different value without yes/no also replaces it; the same value repeated counts as agreement.
- Language: first sentence in Devanagari with a need picks Hindi directly; a short utterance that is only a language name switches language mid-flow (ignored if it is a state name like "Tamil Nadu").
- Bug caught by tests: "my father's name is Ramlal" became "S Ramlal" because the apostrophe split the word. Normaliser now drops apostrophes before tokenising.
- 178 tests: 3 full conversations (Hindi father/old-age, Tamil widow/self, Hinglish in English mode) + confidence, corrections, silence, human, off-topic, no-match, full account number refused, submit outage, END, help/wait/back/language switch/taps, summary field fixes, branching.

## 2026-11-29 — Phase 3 done (voice adapters)
- Amit's Windows laptop: no Hindi or Tamil Windows voices; Tamil is listed in Chrome languages. Chrome's built-in "Google हिन्दी" covers Hindi TTS; Chrome has no Tamil voice, Edge's online voices include Tamil → recommend Edge for Tamil, captions otherwise.
- Decision: barge-in is tap-to-interrupt (mic button), not voice barge-in. Listening while the laptop speaker plays would make Saathi hear itself; tap is reliable for the demo. (Report said "stop speaking the moment the user talks" — revised.)
- Decision: tap mode adds a typed-answer box, so the full flow still works without a microphone (judges' machines, blocked mic). Typed answers count as confidence 1.
- The language menu is always heard with the hi-IN recognizer ("हिंदी/तमिल/इंग्लिश" transcribe well); later turns use the chosen language.
- Controller tests use fake speech/TTS: full voice-only Hindi run, menu spoken in three languages, missing Tamil voice notice, silence, permission denied → tap + typing, network → tap → retry, pause/resume, submit throwing → handover. 190 tests total.
- Workspace note: a just-edited file may need a second copy into the project folder before the new version shows up.

## 2026-11-29 — Phase 4 done (interface) + voice-loading fix
- Real-device result (Amit): Hindi heard and spoken in Chrome; Tamil heard and spoken in Edge. Debug line showed "voices: all false" in Edge although Tamil spoke.
- Bug: voice availability was read once at Start, before Edge finished loading its online voices. Fix: TtsProvider.onVoicesChanged + controller re-reads availability on every turn and on voiceschanged; ready() waits up to 3 s; notice clears when the voice arrives. Test added (191).
- Design revised (see design.md): dropped the cream/teal plan (too close to generic generated looks) for limewash + neel ink + marigold + leaf stamp; Ek Type fonts (Baloo 2 / Baloo Thambi 2, Mukta / Mukta Malar) replace Noto.
- Interface: welcome with three-script greeting and sample slip; progress; Saathi line; "You said" marigold bubble; big state-coloured mic; Yes/No; typed answers; back/hear again/help/talk to a person; application slip with stamped rows, documents list, receipt stamp; handover and end cards; diagnostics panel.
- Screenshots reviewed with Playwright + fake speech (desktop and 390px mobile, Hindi and Tamil). Fixed from review: ruled-paper lines cut wrapped values → row borders; income text too long → compact rupee range; char-per-line wrap in narrow slip → column widths + badge wraps; leftover "You said" on final screens hidden; spoken line hidden behind handover card.

## 2026-11-29 — Phase 5 (shipping) started
- Live link: GitHub Pages via `.github/workflows/pages.yml` (tests → build with BASE_PATH=/<repo>/ → deploy). HTTPS, free, redeploys on every push. Vite `base` comes from BASE_PATH (default "/" for Docker). Pages cannot send nginx's security headers; that is acceptable for a static demo with no backend.
- README rewritten for judges: 2-minute spoken script, Tamil-in-Edge note, mermaid architecture, failure table, dependencies + what happens if they get costly, tests/CI, honest limits. The dependencies table doubles as pitch-deck section 3.

## 2026-11-29 — Build complete
- Amit's real-device check of the designed UI: looks good, speech is heard correctly. No threshold or vocabulary tuning needed so far.
- Build phases 0–5 done. Next: demo video (≤ 3 min, YouTube) and pitch deck (PDF, text-first).
