# PRD — AURA mobile (Android)

**Status:** Draft v0.1 · 2026-12-22
**Source:** condensed from this project's `ARCHITECTURE.md`, `CLAUDE.md`, `SPRINT_STATUS.md` and the product requirements Ankit has stated. The BRD (`aura_brd_development_plan.docx`) is the formal reference and wins if they differ.

## 1. Purpose
The AURA mobile app is where the assistant lives day to day. It owns the microphone, camera, notification shade and the phone's native abilities. Everything that has to happen on the phone itself is here; reasoning, storage and integrations are in `aura-backend`.

## 2. Users and platform
Ankit only. Android first (React Native, JavaScript, plus Kotlin native modules), because the notification listener and accessibility service do not exist on iOS in a usable form. Dev target: Pixel 8 emulator, API 36.

## 3. Goals
1. Hands-free voice: speak, AURA understands, acts and answers aloud.
2. Keep the user informed without looking: read out important mail and messages, respect mute and backlog.
3. Do things on the phone by voice (calls, alarms, calendar, opening chats, pre-filling payments) with the user confirming anything that matters.
4. Recognise people and the user by voice, and later by face.

## 4. Non-goals
- Never captures, stores, reads or relays an OTP or payment PIN. OTPs are typed by the user in the visible screen.
- Never completes a payment. GPay and similar are opened pre-filled; the user confirms with their own PIN or biometric.
- Never types passwords; WebView logins use OS autofill.
- No automatic recording or summarising triggered by a raised voice. It may only ask afterwards whether to save a summary.
- No business logic or Claude calls on the phone.
- No sensitive document storage on the device (see open question 1).

## 5. Functional requirements

| ID | Requirement | Release |
|---|---|---|
| M-1 | App runs on the emulator and calls `GET /health`; Home screen shows backend status | R0 |
| M-2 | Push-to-talk mic, speech → backend → spoken answer; basic chat screen; system prompt | R1 |
| M-3 | Foreground mic service (Kotlin) for continuous listening, surviving backgrounding | R2 |
| M-4 | Send transcribed commands to `POST /command`; execute returned native or deep-link actions; show confirmation prompts for gated actions | R2 |
| M-5 | Local TTS (Piper or XTTS-lite): male, friendly default; cloned voice from a supplied sample, default preset otherwise | R1–R2 |
| M-6 | Screens: Home, Inbox, Tasks, Recordings (MoM), Calendar, Financial, Documents, Settings | R3–R8 as each backend area lands |
| M-7 | Notification listener (Kotlin): intercept WhatsApp, LinkedIn and similar, read-only; forward to `POST /notifications/ingest`; speak alerts when unmuted; mute and backlog | R4 |
| M-8 | Conversation capture that produces a MoM through the backend, no raw audio kept; tone detection only prompts afterwards | R5 |
| M-9 | Camera capture and vision Q&A ("what is this?") | R5 |
| M-10 | Tier 1 native actions: calls, SMS, alarms, calendar, flashlight | R6 |
| M-11 | Tier 2 deep links: open a WhatsApp chat, open GPay with pre-filled payment (user confirms) | R6 |
| M-12 | TV control (Cast, ADB or Android TV Remote Protocol) | R6 |
| M-13 | Tier 3 accessibility service: narrow, with a hard-coded deny-list for payment and credential screens | R6+ (Phase 8; TBC) |
| M-14 | Voice and face identification of the user; learn and tag people he introduces (friend, wife, etc.) | R7 |
| M-15 | WebView flows for EPFO, Swishy, Swiggy status, with OS autofill and user-typed OTP | R8 |
| M-16 | Multi-language: speak and show content in a requested language | TBC |

## 6. Non-functional requirements
- **Language:** JavaScript only in the React Native layer (project rule); Kotlin only for native modules.
- **Design:** follow `DESIGN.md` (tokens in `src/theme/tokens.js`, required skill workflow, definition of done).
- **Privacy:** audio is processed and discarded; only summaries leave the device; no secrets in the app bundle; backend URL comes from config, not code.
- **Battery and OS:** foreground service shows a persistent notification; handle Android permission prompts (mic, camera, notification access, accessibility) with clear in-app explanations.
- **Native modules are added per phase,** not early: stubbed in `src/native/` until their sprint.

## 7. Release scope
Active in every release, R0–R9 (see `SPRINT_STATUS.md`). Build only the current sprint.

## 8. Acceptance — Sprint 1 (R0 Foundation)
- [x] Real React Native project generated: `AURA` (RN 0.89.0, package `com.aura`).
- [x] Emulator created (Pixel 8, API 36) and visible to `adb devices`.
- [x] Generated TypeScript (`App.tsx`, `tsconfig.json`) converted to JavaScript.
- [x] Starter files applied (`App.js`, `src/screens/HomeScreen.js`, `src/services/api.js`, `src/native/README.md`).
- [x] App runs on the emulator and the backend health check shows green.

## 9. Open questions
1. **Aadhaar/PAN:** earlier decision was device-only; the architecture says server-side in a hardened S3 bucket. Which one, and does the mobile doc's "never on-device" line stand?
2. **STT/TTS location:** fully on-device (Whisper, Piper) or partly via backend, and on which devices?
3. **Always-on listening:** battery and privacy limits (hours, wake word or always-open mic)?
4. **Face identification:** on-device only, or does the backend see face data?
5. **Accessibility service:** is it needed for v1, or can deep links and WebViews cover the flows?
