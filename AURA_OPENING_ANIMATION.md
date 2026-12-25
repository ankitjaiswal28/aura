# AURA opening animation: instructions for the mobile app

Written 2026-12-25 from the web session, where this is built in `aura-web`.
The goal is the same opening on mobile, so both apps feel like one product.

This is extra to the Sprint 2 checklist in `SPRINT_STATUS.md`. Follow this
repo's `CLAUDE.md` and `DESIGN.md`, and plan before writing code.

## Reference code (read it, don't edit it)
In `D:\Personal\My Projects\Next Js\aura-web` (check `git status`: these may
not be committed yet):

| File | What it holds |
|---|---|
| `lib/drawBoot.js` | Every shape, position and timing, on a 680 x 400 scene |
| `lib/boot.js` | Start-up sound notes, total length (13 s), status wording |
| `components/AuraBoot.js` | Full screen, autoplay, sound and reduced-motion behaviour |

## What happens (seconds)
| Time | Stage |
|---|---|
| 0.0 - 2.0 | Three power lines (red, yellow, green) run in from the edges; pulses keep travelling along them |
| 1.8 | A yellow point lights in the centre |
| 2.2 - 5.2 | Four rings assemble one by one (light blue, blue ticks, light blue, yellow) |
| 4.0 - 7.5 | A neural sphere of 110 linked points builds node by node and rotates |
| 7.4 - 8.8 | Bursts of dots spread around the core |
| 8.8 - 9.8 | Frame line along the bottom, compass scale on top |
| 9.4 - 11.5 | Side panels: Activity, Signal, Radar, Data flow (decoration, not real data) |
| 11.6 | "AURA" appears with an yellow shockwave and the backend status |

On a phone the web version shows only the centre of the scene and leaves out
the four side panels. Do the same.

## Colours
Background `#121212`, text `#FFFFFF`, secondary `#9AA0A6`, blue `#4285F4`
(main), light blue `#8AB4F8`, yellow `#FBBC05`, red `#EA4335`, green `#34A853`.
These replace the earlier violet and blue theme, so update the mobile theme and
`DESIGN.md` to match. Red is decoration here; keep coral `#ff8a80` for errors.

## Rules
- Say "AURA online" only when the backend health check passed; otherwise
  "AURA offline" or "Connecting…".
- Sound is a start-up effect only. No spoken greeting: AURA's voice will come
  from the backend later.
- Full screen: use the whole display. The power lines start at its edges.
- It starts by itself, with sound, when the app opens. No Start, Replay, Pause
  or Mute buttons, and no subtitle.
- Show a still finished frame when the device asks for reduced motion.
- The app must stay usable: don't block the user for 13 seconds. Let a tap
  skip the opening.
- JavaScript only.

## Decide before building
- **Drawing:** likely `@shopify/react-native-skia` or `react-native-svg` with
  Reanimated. Neither is installed. Check support for React Native 0.89.
- **Sound:** the web generates it with Web Audio, which React Native does not
  include. Either export it once to an audio file or add a Web Audio library.
