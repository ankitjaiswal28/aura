# Mobile voice loop (Sprint 2): design and plan

Backend contract: `aura-backend/docs/superpowers/specs/2026-12-25-core-voice-loop-design.md`.
Approved by Ankit from mockups on 2026-12-25 (option A: our own small Android audio module).

## Screens
Idle home plus a "Hold to talk" button. Once talking starts: compact AURA header, chat (user right,
AURA left, errors in a red box), live level bars while recording. Chat is not saved.

## Parts
| File | Job |
|---|---|
| `src/voice/conversation.js` | Pure chat state from backend messages |
| `src/services/api.js` `openVoice` | The `/voice` WebSocket |
| `src/native/NativeAuraAudio.js` + `android/.../audio/` | TurboModule: record m4a, play WAV in order |
| `src/voice/useVoiceChat.js` | Permission, record, send, time-out (60 s), play |
| `src/components/TalkButton.js`, `ChatList.js`, `LevelBars.js` | UI |

## Rules
Recording stops itself at 55 s (backend limit 60 s). A press under half a second only shows a hint.
The button is off while a reply is coming. Going to the background stops the mic and the voice.
Out of scope: continuous listening (later sprint), saved history, physical phone.

## Order
1. Conversation state and `openVoice`, test first. 2. Android module. 3. Hook and UI, test first.
4. Build and run on the emulator.
