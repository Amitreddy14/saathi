# Saathi · साथी · சாத்தி

[![CI](https://github.com/Amitreddy14/saathi/actions/workflows/ci.yml/badge.svg)](https://github.com/Amitreddy14/saathi/actions/workflows/ci.yml)

**Apply for a government pension by speaking — in Hindi, Tamil or English.**

Saathi is a voice-first prototype for India. A first-time smartphone user who cannot read or type speaks to Saathi in their own language; Saathi finds the pension scheme they qualify for, fills the application by voice, reads every detail back for confirmation, and returns a reference number.

Theme: **Public infrastructure and civic services.**

> Prototype scope: one core flow, end to end, with a mock government backend. No real data is sent anywhere and nothing is stored after the session.

## Run it (one command)

```bash
docker compose up --build
```

Then open **http://localhost:3000** in **Chrome or Edge** and allow the microphone.

- No secret keys are needed. The app starts without a `.env` file.
- `.env.example` lists optional build-time settings only.

## Run without Docker

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit + scripted conversation tests
npm run build      # production build into dist/
```

## Continuous integration

Every push and pull request to `main` runs [.github/workflows/ci.yml](.github/workflows/ci.yml):

1. **verify**: `npm ci`, dependency audit (high/critical), typecheck, tests, production build.
2. **docker**: `docker compose up --build` with no `.env`, waits for port 3000, checks the main screen is the app (not a default page), checks SPA routing and security headers.

Dependabot opens weekly update PRs for npm packages, GitHub Actions and the Docker base images.

## Browser support

Speech recognition uses the browser's Web Speech API, available in Chrome and Edge (desktop and Android). Firefox and some others do not support it; Saathi then switches to tap-only mode. The microphone works only on `localhost` or HTTPS.

## Project docs

| File | What it holds |
|---|---|
| [docs/PRD.md](docs/PRD.md) | Problem, users, flow, scope |
| [docs/Architecture.md](docs/Architecture.md) | How it works, stack, folders, failure policy |
| [docs/rules.md](docs/rules.md) | Rules for anyone editing the code |
| [docs/design.md](docs/design.md) | Colours, type, layout, states |
| [docs/task.md](docs/task.md) | Build tasks by phase |
| [docs/memory.md](docs/memory.md) | Decisions and change log |

## Status

Phases 0–2 complete: scaffold, multilingual understanding, and the conversation state machine (178 tests, including full Hindi, Tamil and Hinglish conversations and every failure path). Voice and interface in progress.
