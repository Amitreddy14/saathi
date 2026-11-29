# PRD — Saathi

## One line
Saathi lets a low-literacy Indian citizen apply for a government pension entirely by speaking, in Hindi, Tamil or English, with no typing and no reading.

## Theme
Public infrastructure and civic services.

## Problem
Welfare benefits exist, but claiming them is text-heavy and English/Hindi-first. First-time smartphone users in villages and small towns cannot read the forms, cannot type in Indic scripts, and often pay a middleman at the Common Service Centre (CSC) or give up.

## Users
| Persona | Who | Language | First words | Hard part |
|---|---|---|---|---|
| Ramesh, 34 | Daily-wage worker, applying for his father | Hinglish, Bhojpuri-influenced Hindi | "Mere pitaji ko pension chahiye" | Mixes English words, noisy street |
| Lakshmi, 58 | Widow, applying for herself | Tamil, some Tanglish | "Enakku pension apply pannanum" | Soft voice, cannot read the screen |
| Suresh, 66 | Retired farmer | Hindi, slow, long pauses | "Kya mujhe pension milegi?" | Says numbers as words ("sattar") |

## The core flow (the only flow in this prototype)
Choose language → say the need → who it is for → age → state → widow (if female) → land → income band → scheme result + documents → name → village → last 4 bank digits → summary → submit → reference number.
Every captured value is read back and needs a "yes" before it is stored.

## Must have (prototype)
- Works by voice alone; the screen only mirrors speech with captions.
- Hindi, Tamil, English, including mixed speech.
- Read-back confirmation on every field.
- Global commands at any step: help, human, wait, back.
- Silence, noise, low confidence, misheard numbers, off-topic speech all handled (see Architecture.md).
- Human fallback: a CSC handover screen with the case pre-filled.
- Tap-only mode if the microphone is blocked or speech is unsupported.
- Starts with `docker compose up` on port 3000, no secret keys.

## Out of scope
Real government APIs, Aadhaar/eKYC, telephony/IVR, WhatsApp, accounts, storage after the session, more than 3 mock schemes.

## Success signals (pilot proposals, not forecasts)
- 60%+ of sessions that reach RESULT reach DONE.
- 95% of confirmed fields match what the user meant.
- Under 8 minutes to submit.
- Under 25% of sessions need the human fallback.

## Main risk
Misheard data being submitted. Mitigation: mandatory read-back, confidence policy, 3-correction limit, human fallback.
