# design.md — visual identity

## Principle
The screen is a mirror of the conversation, not a form. A person who cannot read must still know three things at a glance: **is Saathi talking, is it listening, did it hear me.** Colour and motion carry those three states; text is secondary.

## Colours
| Token | Hex | Use |
|---|---|---|
| `--bg` | #FBF7F0 | warm paper background |
| `--surface` | #FFFFFF | caption cards |
| `--ink` | #1C2430 | main text |
| `--ink-soft` | #5B6573 | secondary text |
| `--primary` | #0F6E64 | Saathi speaking, buttons, brand (deep teal: calm, trustworthy) |
| `--primary-soft` | #DCEFEC | Saathi caption background |
| `--listen` | #D9822B | listening state (marigold), mic ring |
| `--listen-soft` | #FBEBDA | user caption background |
| `--ok` | #2F7D32 | confirmed, done |
| `--danger` | #B42318 | errors, fallback banner |
| `--line` | #E6DFD3 | borders |

Contrast: all text on its background meets WCAG AA (4.5:1).

## Type
- Font stack: "Noto Sans", "Noto Sans Devanagari", "Noto Sans Tamil", system-ui, sans-serif (self-hosted).
- Saathi caption: 22px / 1.4, weight 600.
- User caption: 20px / 1.4, weight 500.
- Secondary/romanised line: 15px, `--ink-soft`.
- Buttons: 20px, weight 700.

## Layout (mobile-first, 360–480px wide; centred column on desktop, max 520px)
1. Top bar: "Saathi" wordmark + language chip + help button.
2. Progress dots: 5 stages (Setup, Eligibility, Match, Form, Confirm).
3. Conversation area: Saathi's last line (teal card), what was heard (marigold card), confirmed fields as chips.
4. Mic button: circle at least 40% of viewport height on phones (min 180px), centred, bottom third.
5. Tap row under the mic: big Yes / No buttons (always present as a backup).

## States of the mic button
| State | Look |
|---|---|
| idle | teal circle, mic icon, label "Tap and speak" |
| speaking (Saathi) | teal with slow pulse rings, speaker icon |
| listening | marigold with live ring, mic icon |
| thinking | teal with spinning arc |
| disabled | grey, tap-only mode |

## Components
Caption card (radius 16, padding 16, soft shadow none, 1px `--line` border), field chip (radius 999, ok-green tick), primary button (radius 14, min height 56), fallback screen (full-page, large CSC call card).

## Spacing
8px grid: 8, 16, 24, 32, 48.

## Motion
Only to show state: pulse for speaking, ring for listening. Respect `prefers-reduced-motion` (no pulse, colour change only).

## Accessibility
Every button has an aria-label in the session language; `aria-live="polite"` on captions; focus ring 3px `--listen`.
