# design.md — visual identity

## Idea: the form that fills itself
Saathi's users have stood in queues holding paper forms and waited for an officer's stamp. The one memorable element is that **paper application slip**: every answer the user confirms is written onto it with a green rubber-stamp tick, the value being checked shows in marigold, and at the end the receipt number is stamped across it. Everything else stays quiet.

The screen mirrors the conversation; text is secondary. A person who cannot read must still see at a glance **who is talking** (indigo = Saathi, marigold = you) and **what has been agreed** (stamped rows).

## Colour (from village life, not app defaults)
| Token | Hex | Meaning |
|---|---|---|
| `--limewash` | #EEF2F7 | background: whitewashed walls tinted with neel |
| `--ink` | #1A2350 | text, neel ink |
| `--indigo` | #2E3E9E | Saathi's voice, primary buttons, progress now |
| `--marigold` | #E8930C | the user's voice, listening state, "checking" |
| `--leaf` | #2F7A4A | confirmed stamp, Yes button, progress done |
| `--sindoor` | #B8322A | human handover, "talk to a person" |
| `--paper` | #FFFFFF | the application slip |

Deliberately avoided: cream + terracotta, dark mode with one neon accent, a stack of identical rounded cards. The slip is the only card.

## Type
Two Indian-designed families from Ek Type, each with matching Devanagari, Tamil and Latin cuts, self-hosted:
- **Baloo 2 / Baloo Thambi 2**: Saathi's spoken line, wordmark, big buttons. Rounded and warm, legible for low-literacy readers.
- **Mukta / Mukta Malar**: body, form labels and values.
Scale: greeting 92/48px, Saathi line 38→26px, heard text 21px, slip values 19px, body 17px, labels 15px. Sentence case everywhere, no all-caps labels.

## Layout
- Mobile first: header (wordmark, language switch) → 5-stage progress (a real sequence) → Saathi's line → what you said → big mic → Yes/No → type instead → secondary links → slip.
- Desktop ≥ 960px: conversation left, slip right (sticky).
- Welcome: three-script greeting ("बोलिए। பேசுங்கள். Just speak.") with a sample slip on desktop that shows the idea before anyone speaks.

## Mic button states
idle indigo · speaking indigo with slow breathing ring · listening marigold with expanding ring · thinking grey · paused pale · tap mode white with indigo outline (press = retry microphone).

## Motion
Only two moments: the listening ring (state) and the stamp landing when a field is confirmed (response to the user's yes). `prefers-reduced-motion` removes both.

## Accessibility
Every control is a real button with a label in the session language; captions are `aria-live`; focus ring 3px marigold; all text meets WCAG AA on its background; Yes/No and a typed-answer box always exist as alternatives to voice.

## Diagnostics
Long-press the wordmark (or Alt+D, or `?debug`) to see state, confidence, retries and the voice chosen per language.
