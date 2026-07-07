# Accessibility

**Target: WCAG 2.2 AA.** Automated axe-core checks pass with **zero critical or serious violations** on every page (`tests/e2e/a11y.spec.ts`, run via `npm run test:a11y`).

## Hands-free guarantee
- Every task is completable **by voice alone** — the screen is a caption/confirmation surface, never a requirement.
- Modes: wake word, push-to-talk (Spacebar / large mic), and continuous conversation with **barge-in** (speaking interrupts playback).
- A global voice-command router maps utterances (any language) to app intents: "schemes dikhao", "meri complaint ka status", "dobara bolo", "switch to Tamil", "form bharo", "madad".

## Perceivable
- Colour contrast ≥ 4.5:1 for all text (the actionable saffron is darkened to `#b4530a` for 5:1 on white; muted/warn tones tuned to pass).
- **State is never colour-only** — the voice orb and every status use an icon + text label as well as colour.
- Captions accompany all spoken output; `aria-live="polite"` regions announce voice state and answers to screen readers.
- Base font 18px; large type scale for low-vision users.

## Operable
- Full keyboard operability; visible Ashoka-blue focus rings on every interactive element; logical tab order; a "Skip to content" link.
- Touch targets ≥ 44px (the mic control is larger).
- `prefers-reduced-motion` respected — the voice-orb animation is disabled and replaced by a static state label.

## Understandable
- Sentence-case, plain-verb copy, no jargon. Errors explain what happened + how to recover, in SETU's voice. Empty states invite action.
- The whole UI localises via the native-script language picker (English, हिन्दी, मराठी, தமிழ், বাংলা, తెలుగు).

## Robust
- Semantic landmarks (`header`, `nav`, `main`), labelled controls (`aria-label` on the mic, selects, links), and `aria-current` on the active nav item.
