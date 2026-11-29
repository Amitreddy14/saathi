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
