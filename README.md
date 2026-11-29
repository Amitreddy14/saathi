# Saathi · साथी · சாத்தி

[![CI](https://github.com/Amitreddy14/saathi/actions/workflows/ci.yml/badge.svg)](https://github.com/Amitreddy14/saathi/actions/workflows/ci.yml)
[![Live demo](https://github.com/Amitreddy14/saathi/actions/workflows/pages.yml/badge.svg)](https://amitreddy14.github.io/saathi/)

**Apply for a government pension by speaking: in Hindi, Tamil or English. No reading or typing needed.**

**Live demo:** https://amitreddy14.github.io/saathi/ (open in Chrome or Edge and allow the microphone)

Theme: **Public infrastructure and civic services.**

## The problem

Hundreds of millions of Indians now own a smartphone but cannot comfortably read, type or navigate the apps and forms that deliver welfare. A widow eligible for a pension often never claims it, or pays a middleman at the Common Service Centre to fill a form she cannot read. Saathi replaces the form with a conversation in the user's own language.

## What it does (the one core flow, end to end)

1. The user picks a language by saying it: "हिंदी", "தமிழ்" or "English".
2. They say what they need, in their own words: *"Mere pitaji ko pension chahiye."*
3. Saathi asks a few spoken questions (who it is for, age, state, land, family income) and **reads every answer back for a yes**.
4. It names the scheme they qualify for and the three documents to bring.
5. It fills the form by voice (name, village, last four bank digits), reads the whole form back, and submits on a clear "yes".
6. The user gets a receipt number, spoken digit by digit and stamped on the on-screen application slip.

At any point the user can say **"insaan" / "human" / "அதிகாரி"** to be handed to a person at the Common Service Centre with everything already filled in.

> Prototype scope: one flow, a mock government backend, three illustrative schemes. No data leaves the browser and nothing is stored after the session.

## Try it: a 2-minute script

Open the live demo (or `http://localhost:3000`) in **Chrome**, press **बोलना शुरू करें / Start speaking**, allow the microphone, and say:

| Saathi asks | You say |
|---|---|
| Language | "हिंदी" |
| What do you need? | "मेरे पिताजी को पेंशन चाहिए" |
| I heard: for your father. Right? | "हां" |
| How old is your father? | "छिहत्तर साल" (or "76") then "हां" |
| Which state? | "उत्तर प्रदेश" then "हां" |
| Land in his name? | "नहीं" |
| Yearly family income? | "पचास हजार से कम" then "हां" |
| Shall we start the application? | "हां" |
| Father's full name? | "रामलाल वर्मा" then "हां" |
| Village? | "रामपुर" then "हां" |
| Last four bank digits? | "चार पांच दो एक" then "हां" |
| (reads the form back) | "हां" |

Things worth trying: say a wrong age and then *"नहीं, 67"*; say the whole account number (it refuses to store it); say *"वापस"* (back), *"रुको"* (wait), or *"इंसान से बात करनी है"* (human). In English: *"Mere father ko pension chahiye"*, *"seventy six"*, *"double five two one"*.

**Tamil:** Chrome has no Tamil voice, so open the demo in **Microsoft Edge** to hear Saathi speak Tamil. In Chrome it still listens in Tamil and shows Saathi's lines as text.

## Run it (one command)

```bash
docker compose up --build
```

Then open **http://localhost:3000** in Chrome or Edge and allow the microphone.

- No secret keys. The app starts without a `.env` file; `.env.example` lists two optional settings.
- Without Docker: `npm install`, `npm run dev` (port 3000), `npm test`, `npm run build`.

## How it works

```mermaid
flowchart LR
  U((User)) -- speech --> STT[Speech-to-text adapter<br/>Web Speech API]
  STT -- text + confidence --> I[Interpreter<br/>numbers, yes/no, intents,<br/>states, income]
  I --> M[State machine<br/>pure, 20 states,<br/>confirm every value]
  M <--> API[Mock government API<br/>scheme match, submit]
  M -- lines to say --> TTS[Text-to-speech adapter<br/>speechSynthesis]
  TTS -- audio --> U
  M -- state --> UI[Interface<br/>captions + application slip]
```

- **Understanding three languages and their mix.** Hindi in Devanagari, Tamil in Tamil script, English, and romanised Hinglish/Tanglish are all read by one interpreter. Numbers work as digits, native words (छिहत्तर, எழுபத்தாறு), romanised words (chhihattar), English (seventy six), multipliers (pachaas hazaar, ஐம்பதாயிரம், डेढ़ लाख) and digit-by-digit speech ("double five").
- **A pure state machine** (`src/flow/machine.ts`) decides every reply. It never touches the microphone or network, so every conversation is reproducible in tests.
- **Voice adapters** (`src/voice/`) wrap the browser's speech APIs behind two small interfaces, so a better Indian-language engine (e.g. BHASHINI / VoicERA) can replace them without touching the flow.

### When things go wrong

| Situation | What Saathi does |
|---|---|
| Silence or noise | Asks again; after 3 misses in a row, hands over to a human |
| Low recognition confidence | Never accepts silently: "I think you said … Is that right?" |
| Misheard value | "No, 67" replaces it; 3 corrections on one field → human, data kept |
| Mixed languages | Accepts words from all three languages in every answer |
| Misspelt state ("rajastan") | Fuzzy match, always confirmed |
| Full bank account number spoken | Refused and not stored; asks for the last four digits only |
| Off-topic speech | Says what it can help with; 3 times → human |
| Microphone blocked / no mic / browser can't listen | Switches to Yes/No buttons and a typed-answer box |
| No voice for the language (Tamil in Chrome) | Shows Saathi's lines as text and suggests Edge |
| Submission fails | Hands over to the Common Service Centre with the case kept |

## What it depends on

| Dependency | Used for | If it gets costly or stops working |
|---|---|---|
| Browser Web Speech API (Chrome/Edge; Google/Microsoft cloud recognisers) | Speech-to-text in hi-IN, ta-IN, en-IN | Free today. The `SpeechProvider` adapter lets us switch to BHASHINI / VoicERA (government, open) or a self-hosted model; typed answers keep the flow usable meanwhile |
| Browser speechSynthesis (Google हिन्दी in Chrome, Microsoft online voices in Edge) | Text-to-speech | Captions already carry every line; the `TtsProvider` adapter allows BHASHINI TTS |
| Mock API (in the app) | Scheme matching and submission | Real integration would go through a state's welfare portal or UMANG |
| Fonts (Baloo 2, Baloo Thambi 2, Mukta, Mukta Malar; self-hosted) | Devanagari, Tamil and Latin text | Bundled in the build, no network needed |

No paid API and no secret keys are used.

## Tests and CI

- **191 tests** (`npm test`): number parsing round-trips for every age 18–110 in all three languages, the interpreter, state names, validators, mock API, prompts, three full scripted conversations (Hindi, Tamil, Hinglish), every failure path, and the voice controller with fake microphone and speaker.
- **CI** (`.github/workflows/ci.yml`) on every push: dependency audit, typecheck, tests, build, then `docker compose up` with no `.env`, checking port 3000 serves the app and its security headers.
- **Live demo** (`.github/workflows/pages.yml`): tests, then build and publish to GitHub Pages.

## Limits (stated honestly)

- Scheme rules are placeholders, not real government eligibility rules.
- Tamil prompt text is best-effort and needs review by a native speaker.
- Speech recognition quality on strong rural accents depends on the browser's engine; the read-back step is the safety net.
- Recognition works in Chrome and Edge (desktop and Android), not Firefox.

## Project docs

[PRD](docs/PRD.md) · [Architecture](docs/Architecture.md) · [Rules](docs/rules.md) · [Design](docs/design.md) · [Tasks](docs/task.md) · [Decision log](docs/memory.md)
