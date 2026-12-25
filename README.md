# AURA mobile

The Android app for AURA, a personal voice assistant (the assistant is called
Jarvis). Hold the button, speak in Hindi or English, read the chat and hear the
reply. React Native 0.89, JavaScript, package `com.aura`.

AURA has three parts. **Start the backend first**; the others depend on it.

| Part | What it does | Repository | Port |
|---|---|---|---|
| Backend | Speech to text, the model, text to speech | [aura-backend](https://github.com/ankitjaiswal28/aura-backend) | 11023 |
| Mobile (this one) | Microphone, chat, playback | [aura](https://github.com/ankitjaiswal28/aura) | 8081 (Metro) |
| Web | Dashboard showing the AURA scene and backend status | [aura-web](https://github.com/ankitjaiswal28/aura-web) | 3000 |

## What works today (end of Sprint 2)

- Animated opening with sound (tap to skip), then the full-screen home scene
- Push-to-talk, chat screen and spoken replies
- Online / offline indicator for the backend

Not built yet: always-listening mic, typing a question, saved history,
reminders, notifications, device control.

## Install on a new Windows machine

| Software | Version used here | Link |
|---|---|---|
| Git | 2.49 | <https://git-scm.com/downloads> |
| Node.js (includes npm) | 24.14 (needs 22.11 or newer) | <https://nodejs.org> |
| JDK | 17 | <https://adoptium.net/temurin/releases/?version=17> |
| Android Studio | current | <https://developer.android.com/studio> |

In Android Studio's **SDK Manager** install:

- SDK Platform **37** and Build-Tools **37.0.0**
- NDK **28.2.13676358** and CMake **3.22.1**
- Android SDK Platform-Tools and Android Emulator

In **Device Manager** create a virtual device named **`Pixel_8`** (this project
uses API 36). `aura.bat` looks for that exact name.

Set these Windows environment variables, then open a new terminal:

- `JAVA_HOME` = your JDK 17 folder
- `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`
- add `%ANDROID_HOME%\platform-tools` to `Path`

React Native's own guide: <https://reactnative.dev/docs/set-up-your-environment>

## First-time setup

```powershell
git clone https://github.com/ankitjaiswal28/aura.git AURA
```

```powershell
cd AURA
```

```powershell
npm install
```

Then set up the backend by following its README.

## Run it every day

1. In the backend folder, start the backend: `scripts\run.bat`. Wait until it
   says it is running; loading Whisper takes a while.
2. In this folder:

```powershell
.\aura.bat start
```

It starts the emulator and Metro, builds the app and opens it.

```powershell
.\aura.bat status
```

```powershell
.\aura.bat stop
```

The first build takes several minutes.

## Use it

Press and hold **Hold to talk**, speak, release. Allow the microphone the first
time. Transcription runs on the backend machine, so on a laptop CPU the reply
can take 10-30 seconds. The conversation is forgotten when the connection ends.

## Backend address

Set in `src/services/api.js` (`API_BASE_URL`).

| Running on | Address |
|---|---|
| Emulator | `http://10.0.2.2:11023` (default) |
| Physical phone, same Wi-Fi | `http://<your-pc-ip>:11023` |

A physical phone also needs the backend to listen on the network and allow that
address in `VOICE_ORIGINS`; by default it only serves this PC. The setup is
tested on the emulator only.

## Keys and APIs

The app holds **no API keys**. It calls only the AURA backend:

- `GET /health` for the online / offline indicator
- `WS /voice` to send a recording and receive the transcript, reply and audio

## Checks

```powershell
npm test
```

```powershell
npm run lint
```

## Troubleshooting

| Problem | Fix |
|---|---|
| "Unable to load script" | Metro is not linked: run `.\aura.bat start` |
| Gradle: "Unable to establish loopback connection" | See [SETUP.md](SETUP.md); `aura.bat` already works around it |
| Blank or frozen emulator | `.\aura.bat stop`, then `.\aura.bat start` |
| "Could not reach backend" | Start the backend and open <http://localhost:11023/health> |

## Project layout

| Path | Contents |
|---|---|
| `src/screens/` | Home screen |
| `src/components/` | Opening, scene, chat, talk button |
| `src/boot/` | Drawing code for the animated scene (Skia) |
| `src/voice/` | Recording and conversation logic |
| `src/services/api.js` | All backend calls |
| `android/` | Native project, including the audio module |
| `__tests__/` | Jest tests |

## Sprint status

Sprint 1 (foundation) and Sprint 2 (core voice loop) are complete. Next is
Sprint 3-4: continuous listening and command routing. The full plan is in
[SPRINT_STATUS.md](SPRINT_STATUS.md).

## More documents

[SETUP.md](SETUP.md) · [PRD.md](PRD.md) · [ARCHITECTURE.md](ARCHITECTURE.md) ·
[DESIGN.md](DESIGN.md) · [RELEASE_NOTES.md](RELEASE_NOTES.md)
