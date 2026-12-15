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
Near-black HUD background, violet→blue gradient accent, glass-style panels.

## Colour tokens (fixed)
| Token | Value | Use |
|---|---|---|
| `bg` | `#0B0F1E` | Page / screen background |
| `panel` | `rgba(30,25,55,0.55)` | Glass panels / cards |
| `edge` | `rgba(139,92,246,0.28)` | Default border |
| `edgeStrong` | `rgba(56,189,248,0.5)` | Hover / focus / active border |
| `ink` | `#EAF4FF` | Primary text |
| `dim` | `#94A3B8` | Secondary text, labels |
| `violet` → `blue` | `#8B5CF6` → `#38BDF8` | Gradient accent (`linear-gradient(90deg,#8B5CF6,#38BDF8)`) |
| `violet-soft` / `blue-soft` | `rgba(139,92,246,.14)` / `rgba(56,189,248,.14)` | Tinted fills, selected rows |
| `coral` | `#ff8a80` | Errors, destructive, payment/credential warnings |
| `green` | `#6EE7B7` | Success, healthy status |

Brand rules: gradient text only on large display text, never body; status is
never conveyed by colour alone; body text keeps 4.5:1 contrast on `bg`; dark
theme only for now.

## Typography (fixed)
Body: system sans. Data, labels, numbers, timestamps: monospace. Exact stacks
are in the wiring section below. Type scale, spacing and radius are decided by
`ui-ux-pro-max` / `design-system` and then recorded here.

## Tokens file (`src/theme/tokens.js`)
```js
export const colors = {
  bg: '#0B0F1E',
  panel: 'rgba(30,25,55,0.55)',
  edge: 'rgba(139,92,246,0.28)',
  edgeStrong: 'rgba(56,189,248,0.5)',
  ink: '#EAF4FF',
  dim: '#94A3B8',
  violet: '#8B5CF6',
  blue: '#38BDF8',
  coral: '#ff8a80',
  green: '#6EE7B7',
};
```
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
