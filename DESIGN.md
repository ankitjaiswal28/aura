# DESIGN.md — AURA (mobile app)

This file holds only the **fixed brand tokens** and the **required skill
workflow**. Layout, hierarchy, components and motion decisions come from the
skills below, not from rules written here. Visual reference:
`aura_mobile_app_v3.html` (in the AURA docs folder). Same tokens as
`aura-web/DESIGN.md`, so both surfaces feel like one product.

## Skill workflow (required for any UI work)
| Step | Skill | What it does for this project |
|---|---|---|
| 1 | `ui-ux-pro-max` | Decide screens, flows, states and accessibility. Give a short plan **before** writing code. |
| 2 | `design-system` | Check `src/components/` and the tokens below first; extend what exists; document any new component or token here. |
| 3 | `ui-styling` | Implement in React Native with `StyleSheet` and the tokens file below (Tailwind classes don't apply; don't add NativeWind without asking). |
| 4 | `motionsites-web-builder` | Web-oriented: take its timing and choreography principles only, and implement with RN's built-in `Animated`. Honour the OS reduce-motion setting. |

Precedence: the brand tokens in this file and the safety rules in `CLAUDE.md`
are fixed. The skills decide everything else. If a skill's suggestion conflicts
with a token or a safety rule, the token or rule wins — say so. If a skill is
not installed in Claude Code, stop and say so; don't improvise another look.

## Brand look (fixed)
Dark grey HUD background, Google-inspired colours (blue leads), glass-style panels.
Same tokens as `aura-web`. Changed from violet and blue on 2026-12-25 at the owner's request.

## Colour tokens (fixed)
| Token | Value | Use |
|---|---|---|
| `bg` | `#121212` | Page / screen background |
| `panel` | `rgba(48,49,52,0.55)` | Glass panels / cards |
| `edge` | `rgba(138,180,248,0.28)` | Default border |
| `edgeStrong` | `rgba(66,133,244,0.6)` | Focus / active border |
| `ink` | `#FFFFFF` | Primary text |
| `dim` | `#9AA0A6` | Secondary text, labels |
| `blue` | `#4285F4` | Main accent |
| `sky` | `#8AB4F8` | Supporting accent |
| `yellow` | `#FBBC05` | Energy: centre spark, shockwave, a power line |
| `red` | `#EA4335` | A power line. Decoration only |
| `coral` | `#ff8a80` | Errors, destructive, payment/credential warnings |
| `green` | `#34A853` | Success, healthy status, a power line |

Brand rules: gradient text only on large display text, never body; status is
never conveyed by colour alone; body text keeps 4.5:1 contrast on `bg`; dark
theme only for now.

## Typography (fixed)
Body: system sans. Data, labels, numbers, timestamps: monospace. Exact stacks
are in the wiring section below. Type scale, spacing and radius are decided by
`ui-ux-pro-max` / `design-system` and then recorded here.

## Tokens file
`src/theme/tokens.js` holds the values above.

The gradient needs a linear-gradient package — ask before adding one. Spacing,
radius and motion values are decided by the skills and then added to this
file. `App.js` and `src/screens/HomeScreen.js` still hold inline colours;
moving them to this file is part of the first UI task.

## Mobile-specific rules (fixed)
- The mic/listening state must always be visible on screen while the mic is live.
- Payment, OTP and credential screens are plain and calm; the user types OTPs and PINs themselves, and the app never reads or relays them.
- Touch targets ≥ 48dp; respect safe-area insets and the Android back gesture.

## Definition of done for a UI change
- The app runs on the emulator and the backend health check passes.
- Every state (loading, empty, error) exists; no hardcoded colours.
- Checked with the system font size increased and reduce-motion on.
- Irreversible actions go through a confirmation sheet.

## Components
| Component | Use |
|---|---|
| `src/components/AuraBoot.js` | Full-screen Skia splash with sound, then gives way to the home screen. Tap to skip. Still frame with reduce motion. Four cards name what the app can do now; list only real features. |
| `TalkButton` | Hold to talk; filled blue while recording, off while a reply is coming; tap to toggle with a screen reader |
| `ChatList` | User right in blue, AURA left in a panel, errors outlined red with coral text |
| `LevelBars` | "Listening…" and 12 yellow bars showing mic loudness |
| `TypingDots` | Waiting line in the chat until the first reply words; still dots with reduce motion |
| `AuraCore` | Home screen mark: the opening's turning sphere and rings (Skia), small beside the chat; still with reduce motion |
| `AuraScene` | Idle home background: the opening scene without its cards, with a breathing yellow core whose ripples cross the screen, and yellow and blue dots blinking all over it; no boxes on top of it; no graphs or panels; backend status is a small icon at the top right (filled green dot online, struck ring otherwise) |
