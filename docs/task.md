# task.md — build tasks, one at a time

Status: [ ] todo · [~] in progress · [x] done

## Phase 0 — Scaffold
- [x] 0.1 Six docs (PRD, Architecture, rules, design, task, memory)
- [x] 0.2 Vite + React + TS project, strict tsconfig, Vitest
- [x] 0.3 Dockerfile, nginx.conf, docker-compose.yml (port 3000), .dockerignore, .env.example, .gitignore
- [x] 0.4 README with run instructions
- [x] 0.5 `npm run build` and `npm test` pass
- [x] 0.6 GitHub Actions CI (verify + docker smoke test), Dependabot, .gitattributes
- [x] 0.7 First push; CI green on GitHub (Amit runs git)

## Phase 1 — Pure logic
- [x] 1.1 Data: schemes, states list, lexicon (native + romanised + English)
- [x] 1.2 numbers.ts: digits, Hindi/Tamil/English number words, digit-by-digit
- [x] 1.3 interpret.ts: yes/no, commands, intents, relation, income band, state
- [x] 1.4 validators.ts: age, state, bank4, name, village
- [x] 1.5 prompts.ts: full prompt library in hi/ta/en
- [x] 1.6 mockApi.ts: match + submit
- [x] 1.7 Unit tests

## Phase 2 — State machine
- [x] 2.1 Types and session model
- [x] 2.2 States LANG → INCOME with read-back
- [x] 2.3 RESULT, form states, SUMMARY, DONE
- [x] 2.4 Global commands, retries, confidence policy, FALLBACK
- [x] 2.5 Scripted tests: Hindi, Tamil, Hinglish, failure paths

## Phase 3 — Voice adapters
- [x] 3.1 STT adapter (timeout, language, errors, confidence)
- [x] 3.2 TTS adapter (voice selection, fallback when no Tamil voice, barge-in)
- [x] 3.3 Conversation controller hook wiring adapters to the machine

- [x] 3.4 Real-device check on Amit's laptop (Chrome + Edge): mic, Hindi voice, Tamil voice

## Phase 4 — Interface
- [x] 4.1 Layout, mic button states, captions, progress
- [x] 4.2 Tap controls, fallback screen, unsupported-browser mode
- [x] 4.3 Debug panel (long-press title)

- [x] 4.4 Amit tries the designed UI on his laptop (Chrome Hindi, Edge Tamil, phone)

## Phase 5 — Ship
- [x] 5.1 Manual tests on Amit's laptop: designed UI good, recognition hearing correctly
- [x] 5.2 Docker one-command start verified (CI docker job + Amit's Windows laptop)
- [~] 5.3 Free hosting live link: GitHub Pages workflow added; Amit enables Pages (Source: GitHub Actions)
- [x] 5.4 Final README (judge script, architecture, failure table, dependencies, limits)
