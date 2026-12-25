# AURA (Jarvis Mobile) — Architecture

The mobile app owns the microphone, the screen and (later) the device's native
capabilities. Reasoning and data live in `aura-backend`.

**Built** means it is in the code today (end of Sprint 2). **Planned** means it
is not written yet.

## Built today

```
┌──────────────────────────────────────────────┐
│ React Native (JavaScript)                    │
│  App.js → src/screens/HomeScreen.js          │
│  src/components/  opening, scene, chat, mic  │
│  src/boot/        Skia drawing of the scene  │
│  src/voice/       push-to-talk conversation  │
│  src/services/api.js   all backend calls     │
│  src/native/NativeAuraAudio.js (TurboModule) │
├──────────────────────────────────────────────┤
│ Kotlin: audio/AuraAudioModule  record, play  │
└──────────────────────────────────────────────┘
        │ GET /health      │ WS /voice
        ▼                  ▼
              aura-backend (FastAPI, port 11023)
```

| Part | Files | What it does |
|---|---|---|
| Home screen | `screens/HomeScreen.js`, `home/greeting.js` | Full-screen scene, greeting, clock, online/offline icon; chat view while talking |
| Opening and scene | `components/AuraBoot.js`, `AuraScene.js`, `AuraCore.js`, `boot/` | Skia drawing animated on the UI thread (reanimated); start-up sound; honours reduced motion |
| Conversation | `voice/useVoiceChat.js`, `conversation.js`, `base64.js` | Hold to talk, chat state, playback; 55 s recording limit, 60 s reply timeout |
| Chat UI | `components/ChatList.js`, `TalkButton.js`, `LevelBars.js`, `TypingDots.js` | Messages, button, mic level, waiting dots |
| Theme | `theme/tokens.js` | Colours and type (see `DESIGN.md`) |
| Audio module | `android/.../audio/AuraAudioModule.kt` | `MediaRecorder` to m4a, queued WAV playback with `MediaPlayer` |

Permissions: `INTERNET`, `RECORD_AUDIO`. Android is the tested platform; `ios/`
is the generated project and is not used.

### Voice turn (push-to-talk)

1. Hold the button: `AuraAudio.start()` records to a temporary file.
2. Release: the recording is read, the file deleted, and the bytes sent on
   `WS /voice`. One connection is one conversation.
3. The backend streams `status`, `transcript`, `reply_delta`, `audio` (each
   followed by WAV bytes), then `done` or `error`.
4. Text appears in the chat; each sentence is queued and played. Temporary
   reply files are deleted after playing.
5. In the background the app drops a recording in progress and does not speak;
   the answer still appears in the chat.

Speech to text, the model and text to speech all run behind `/voice`; the phone
does none of them. The app holds no API keys and stores no audio or history.

## Planned

| Capability | Why it needs native Kotlin | Phase |
|---|---|---|
| Foreground mic service (continuous call mode) | A foreground `Service` with a notification to keep listening in the background | 2 |
| Notification Listener | `NotificationListenerService` | 4 |
| TV control | ADB over network or the Android TV Remote protocol | 6 |
| Accessibility Service | `AccessibilityService` and screen reading | 8 |

Each gets a small Kotlin module exposed to JS from `src/native/`, built only
when its phase arrives.

- **Continuous call mode (Sprint 3–4):** the mic stays open, speech start and
  end are detected, the user can interrupt a reply. `/voice` and its queue limit
  will need to change for this.
- **Typed questions (Sprint 3–4)** and **command routing:** the backend
  classifies a request; native actions (calls, TV, deep links) run on the phone.
- **Notifications (Phase 4):** forwarded to the backend for logging and muting.

## What lives where

| Concern | Mobile | Backend |
|---|---|---|
| Mic capture, audio playback | yes | |
| Speech to text, model, text to speech | | yes |
| Native device actions (planned) | execution | classification |
| Data storage (planned) | | yes |

## Security rules (apply when the features are built)

- Passwords in WebView automation are filled by Android's autofill, never typed
  by the app from voice.
- OTPs are typed by the user in a visible WebView; the app never reads them.
- The Accessibility Service must hard-block payment and credential screens.

## Folder structure

```
AURA/                      # git root and React Native project
├── App.js
├── src/                   # screens, components, boot, voice, home, services, native, theme
├── android/               # Kotlin audio module under app/src/main/java
├── __tests__/             # Jest
└── aura.bat               # start / stop / status for emulator, Metro and app
```

## Tech stack

React Native 0.89 (JavaScript, new architecture) · Kotlin · React Native Skia ·
Reanimated · react-native-sound · Jest
