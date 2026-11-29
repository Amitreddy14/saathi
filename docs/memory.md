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
