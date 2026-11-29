# rules.md — rulebook for anyone (human or AI) editing Saathi

## Do
- Keep `src/flow/machine.ts` pure: no browser APIs, no timers, no randomness except through injected functions. It must run in Node tests.
- Spoken lines live in `src/flow/prompts.ts`; on-screen interface text lives in `src/ui/strings.ts`. Both keyed by language. No user-facing string literals in components (diagnostics panel excepted).
- Read back and confirm every value the user gives, including numbers that look certain.
- Keep one question per turn, under 20 spoken words.
- Keep browser APIs behind `src/voice/*` adapters.
- Add or update a test with every behaviour change. `npm test` and `npm run build` must pass before a phase is done.
- TypeScript strict mode; no `any` without a comment explaining why.
- Log decisions and bugs in `docs/memory.md`.

## Don't
- Don't call real government APIs or any paid API.
- Don't ask for or store full Aadhaar or full bank account numbers. Only the last 4 bank digits.
- Don't persist anything after the session (no localStorage of personal data, no cookies, no backend).
- Don't require any secret key to start. A future optional key must show a "key not set" message when missing.
- Don't add a state-management or UI library; React + CSS is enough.
- Don't guess on low-confidence speech.

## Libraries allowed
react, react-dom, vite, @vitejs/plugin-react, typescript, vitest, @fontsource/* fonts. Anything else needs a note in memory.md.

## Error handling
- Every adapter call can fail; catch it and turn it into a state-machine event (`SILENCE`, `ERROR`) rather than throwing into React.
- Speech API missing or permission denied → tap-only mode, never a blank screen.
- Submission failure → FALLBACK with the case kept.

## Security
- nginx sends security headers (CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy microphone=(self)).
- No `dangerouslySetInnerHTML`. Recognised text is rendered as plain text only.
- No user input is ever executed or sent anywhere.
- Production build has the debug panel hidden behind a long-press, showing only session data.
