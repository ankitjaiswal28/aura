# AURA opening animation (mobile): design

Status: approved by Ankit 2026-12-25. Source: `AURA_OPENING_ANIMATION.md`.
Reference (read only): `aura-web` `lib/drawBoot.js`, `lib/boot.js`, `components/AuraBoot.js`.
Look and layout: `docs/superpowers/previews/aura-opening.html`, layout only.

## Intent
Mobile opens with the same timeline and sound as web. Extra to the Sprint 2 checklist.
Colours and layout now differ from web, by Ankit's choice (web is unchanged).

## Look (changed during the build)
Ankit replaced the Aurora palette with the web app's colours (`aura-web/app/globals.css`), used for the
whole mobile app. The full-screen layout from the preview stays.

## Approaches
| Approach | Trade-off | Result |
|---|---|---|
| Web view running the web code | Least new code, sound for free | Rejected by Ankit: no web view |
| Native drawing with Skia + Reanimated | Smoothest; more native code, drawing is a second copy | **Chosen** |
| `react-native-svg` | Lighter; hundreds of moving elements likely stutter | Rejected |

"Native" means drawn natively by Skia, written in JavaScript. No Kotlin module.

## Behaviour
- Plays once per app launch, not on resume. Starts by itself, with sound. No buttons or subtitle.
- Full screen: status bar hidden during the opening; power lines start at the screen edges.
- Same timeline as web (13 s). The scene fills the screen top to bottom: larger centre, lines from all
  edges, Activity and Signal panels above, Radar and Data flow below (decoration, not real data).
  This replaces the brief's "leave out the side panels". It must scale to other screen heights.
- **The finished scene stays as the home screen**, as on web. It replaces the current title and
  "Backend connected" text, and keeps moving.
- A tap jumps to the finished scene and stops the sound.
- Status in the scene: "AURA online" only after the health check passes, else "AURA offline" or
  "Connecting…". The health check starts at launch, not after the opening.
- Offline: after the opening, show a coral error message and a Retry button (48dp) at the bottom.
- Reduce motion on: still finished frame from the start. The sound still plays, as on web.
- App sent to the background: sound stops, drawing pauses.
- Screen reader: the scene is one image with a label; status changes are announced.

## Parts
| File | Job |
|---|---|
| `src/theme/tokens.js` | Brand colour tokens (web palette) |
| `src/boot/timeline.js` | Length, status wording, stage progress at time `t`. Pure, unit tested |
| `src/boot/scene.js` | Node, link and wire geometry. Pure, unit tested |
| `src/components/AuraBoot.js` | Skia drawing, tap to skip, reduce motion, sound |
| `src/screens/HomeScreen.js` | Health check, `AuraBoot`, error and Retry |
| `scripts/make-boot-sound.js` | Turns the web sound notes into one audio file, run by hand |
| `android/.../res` | Audio file, and a `#121212` launch background (no white flash) |
| `DESIGN.md` | New colours and `AuraBoot` |

## New libraries
`@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`, and one audio
playback library (`react-native-sound` is the first candidate). Published version ranges cover
React Native 0.89 for Skia and Reanimated; **nothing has been built with them yet**.

## Risks and checks
- First step of the plan: install the libraries and get a build running. Stop and report if it fails.
- Glow effects and 110 points may be slow on the emulator. Check frame rate; reduce glow first.
- Done means: Jest and lint pass, it runs on the emulator with sound, and it has been checked with
  reduce motion on, large system font, and the backend both on and off.

## Left to the builder
Skia drawing technique, audio file format, exact error message wording.

## Change after first build
At Ankit's request the animation is now the splash only. When it ends (or on tap) a plain AURA screen
shows the name, the backend status and, when offline, the error and Retry.
