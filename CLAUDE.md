# CLAUDE.md — AURA (Jarvis mobile app)

## What this repo is
The React Native mobile app for Jarvis — owns the microphone, camera,
notification shade, and native device control. See `ARCHITECTURE.md` in
this folder for the JS/native-module split and which capabilities require
Kotlin native modules.

## Project layout
This folder (`D:\Personal\My Projects\Mobile App\AURA`) is the React Native
project root — `package.json`, `android/`, `ios/`, `App`, `src/`. Run `npm`,
`npx react-native ...` and Metro from here. Its parent, `Mobile App`, is the
git root. The app is named **AURA** (Android package `com.aura`); the assistant
inside it is still Jarvis, and the GitHub repo is still called `jarvis-mobile`.
Paths in these docs are relative to this folder.

## Before doing anything else
1. Read `ARCHITECTURE.md` in this repo.
2. Read `SPRINT_STATUS.md` (same folder) for the current sprint and this
   repo's open checklist items.
3. Check the native-module table in `ARCHITECTURE.md` before building any
   feature — Notification Listener, Accessibility Service, foreground mic
   service, and TV control are each tied to a specific later sprint. Do
   not build their native Kotlin modules early just because the JS-side
   placeholder exists in `src/native/`.

## Rules for this repo specifically
- Passwords used in any WebView automation (EPFO, Swishy, etc.) must be
  filled via Android's OS-level autofill — never typed by the app from
  voice/STT output.
- OTP entry always happens in a visible WebView, typed by the user
  directly. The app must never read, intercept, or auto-submit that field.
- The Accessibility Service module (once built, Phase 8) must hard-block
  any action on a screen identified as payment-confirmation or
  credential-entry — this is a code-level check, not a convention to
  remember.
- All backend calls go through `src/services/api.js` — don't scatter raw
  `fetch` calls elsewhere in the codebase.

## After finishing a task
Update the checkbox for it in `SPRINT_STATUS.md` before ending the session.

## Companion repos
`aura-backend` (FastAPI — all Claude calls, data persistence, and
integrations live there) and `aura-web` (Next.js dashboard, no device
control). This app should call the backend for anything beyond pure
device/UI concerns — don't duplicate backend logic here.

## Docs map
| File | Purpose |
|---|---|
| `PRD.md` | What this repo must do, scope, non-goals, acceptance criteria and open questions (read before starting a feature) |
| `ARCHITECTURE.md` | JS vs native-module split, which sprint each native module belongs to |
| `DESIGN.md` | Theme tokens, components, motion rules — read before any UI work (`src/theme/` is created with the first UI task) |
| `SPRINT_STATUS.md` | Current sprint + open checklist items (source of truth) |

## Workflow & skills
**Process (superpowers):** `brainstorming` → `writing-plans` →
`test-driven-development` (for non-UI logic such as `api.js` and parsers) →
`systematic-debugging` for any bug → `verification-before-completion`
(run it on the emulator/device and show the result before ticking
`SPRINT_STATUS.md`) → `requesting-code-review` at sprint end. One task per
session; plan mode for anything touching more than one file.

**Design — use for every screen, component or style change:**
1. `ui-ux-pro-max` — UX decisions, layout, hierarchy, accessibility.
2. `design-system` — tokens and components per `DESIGN.md`; check for an
   existing component before creating one.
3. `ui-styling` — implement using the tokens in `src/theme/`. This is React
   Native: use `StyleSheet`, not Tailwind classes. Do not add NativeWind
   without asking first.

**Motion:** `motionsites-web-builder` is web-oriented. Take its timing,
easing and choreography principles, but implement with React Native's
built-in `Animated` (add `react-native-reanimated` only if the user agrees).
Honour the OS "reduce motion" setting.

If any of these skills is not installed in Claude Code, say so and stop —
don't improvise a different look.
