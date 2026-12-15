# AURA (Jarvis mobile app) — Setup

This folder is the React Native project (React Native 0.89.0, Android package
`com.aura`). Its parent `Mobile App` is the git root. This file is `SETUP.md`
because React Native already generated its own `README.md` here.

Read first: `CLAUDE.md` → `ARCHITECTURE.md` → `DESIGN.md` → `SPRINT_STATUS.md`.

## Run it (Windows, Android emulator)
Prerequisites (already set up): Node, JDK 17, Android Studio with the SDK,
and the Pixel 8 emulator (API 36).

1. Start the backend on port 11023 (`scripts\run.bat` in `aura-backend`).
2. Start the emulator from Android Studio's Device Manager (check with `adb devices`).
3. In a terminal:
   ```
   cd "D:\Personal\My Projects\Mobile App\AURA"
   npm install          # first time only
   npx react-native run-android
   ```

## Pointing the app at the backend
- **Android emulator:** `http://10.0.2.2:11023` (the emulator's alias for your PC's localhost).
- **Physical phone:** use your PC's IPv4 address (`ipconfig`) instead, e.g.
  `http://<your-pc-ip>:11023`, on the same Wi-Fi. The URL lives in
  `src/services/api.js`.

## What NOT to build yet
Notification listener, Accessibility Service, foreground mic service and TV
control need native Kotlin modules and belong to later sprints (Phase 2, 4, 6,
8). `src/native/` stays a placeholder until then.
