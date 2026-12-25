### Version: 0.0.2
**Release Date: [25/12/2026]**

**New Feature - Talk to AURA:**

**A) Option to Ask a Question by Voice:**

1. Hold the "Hold to talk" button, speak in Hindi or English, and release to send.
2. The question and the answer are shown on a chat screen.
3. The answer is also spoken, one sentence at a time.
4. AURA remembers the current conversation, so follow-up questions can be asked.


**New Feature - Opening and Home Screen:**

**B) Option to See AURA Start Up:**

1. The app now has its own icon and opens with an animation with sound. Tap to skip it.
2. Four cards in the opening show what AURA can do.
3. The full-screen home screen shows a greeting, the date, the time and a small online or offline icon.
4. The animation stays still when "reduce motion" is turned on.


**Enhancement - Reliability:**

1. **Quiet in the Background:**
   a) An answer that arrives after you leave the app is shown in the chat but not spoken.

2. **Microphone:**
   a) The screen no longer stays on "Listening..." if you leave the app as the microphone starts.


**Known Limitations:**

1. This is a development build for the emulator. It has not been tested on a physical phone, and no release build was made.
2. The backend address is fixed and works from the emulator only.
3. An answer can take 10 to 30 seconds, because speech is processed on the backend computer.
4. If the connection drops, AURA forgets the conversation without saying so.
5. Battery use of the animated home screen has not been measured.

We believe this release makes AURA an assistant you can talk to. You can ask a question by voice, read the answer and hear it.

### Version: 0.0.1
**Release Date: [24/12/2026]**

**New Feature - AURA Mobile App (Android):**

**A) Home Screen with Backend Status:**

1. The app opens on the AURA Home screen and checks the connection to the AURA backend.
2. A green "Backend connected" message is shown when the backend is reachable.
3. If the backend cannot be reached, an error message is shown instead.


**New Feature - One Command to Run the App:**

**B) Option to Start, Stop and Check the Development Setup:**

1. `aura.bat start` starts the Pixel 8 emulator and Metro, then builds and opens the app.
2. `aura.bat stop` closes the emulator and Metro.
3. `aura.bat status` shows whether the emulator, Metro and the backend are running.


**Enhancement - Reliability and Error Handling:**

1. **Timeout to Prevent Hanging:**
   a) Requests to the backend now stop after 8 seconds, so the Home screen shows an error instead of loading forever.

2. **Automated Tests:**
   a) Tests now cover the backend check (success, error and timeout) and both Home screen messages.


**Enhancement - Project Setup:**

1. **JavaScript Only:**
   a) The generated TypeScript files were converted to JavaScript, as the project rules require.

2. **One Place for Backend Calls:**
   a) All backend calls now go through a single service file, `src/services/api.js`.


**Known Limitations:**

1. This is a development build for the emulator. It has not been tested on a physical phone, and no release build was made.
2. The backend address is fixed and works from the emulator only.
3. A warning banner appears in the app because one screen component (`SafeAreaView`) is out of date.
4. The backend is checked only once. Reload the app to check again.
5. `aura.bat start` may report success even if Metro or the app failed to start.
6. Larger system font and reduce-motion settings have not been checked.
7. Voice input, spoken answers and chat are not part of this release. They are planned for Sprint 2.

We believe this release gives AURA a stable base. The app runs on the emulator, shows clearly whether the backend is reachable, and is ready for the voice features planned next.
