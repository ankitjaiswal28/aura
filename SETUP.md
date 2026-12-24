# AURA (Jarvis mobile app) — Setup

This folder is the React Native project (React Native 0.89.0, Android package
`com.aura`), and it is the git root.

Read first: `CLAUDE.md` → `ARCHITECTURE.md` → `DESIGN.md` → `SPRINT_STATUS.md`.

## Run it (Windows, Android emulator)
Quick way, from this folder in PowerShell. Start the backend first.

```
.\aura.bat start     # emulator, Metro, build and launch
.\aura.bat status
.\aura.bat stop      # emulator and Metro
```

If Gradle fails with "Unable to establish loopback connection", Java cannot
create its socket file in `AppData\Local\Temp`. `aura.bat` works around this;
for manual commands, set this first:

```
$env:JAVA_TOOL_OPTIONS = "-Djdk.net.unixdomain.tmpdir=$($env:USERPROFILE -replace '\\','/')/.gradle/sock"
```

The folder `.gradle\sock` in your user profile must exist. The manual steps:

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
