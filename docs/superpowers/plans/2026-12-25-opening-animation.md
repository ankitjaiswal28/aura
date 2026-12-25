# AURA Opening Animation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** AURA opens with a native, full-screen 13 s animation with sound, which then stays as the home screen.

**Architecture:** Pure JS modules hold timeline and layout. One Skia drawing function records a picture each frame, driven by a Reanimated shared value. `HomeScreen` owns the health check and passes status to `AuraBoot`.

**Tech Stack:** React Native 0.89.0, `@shopify/react-native-skia` 2.14.0, `react-native-reanimated` 4.9.0, `react-native-worklets` 0.15.0, `react-native-sound` 0.13.0, Jest.

**Spec:** `docs/superpowers/specs/2026-12-25-opening-animation-design.md`
**Drawing reference:** `docs/superpowers/previews/aura-opening.html` (the `draw` function, palette `aurora`). Sound reference: `aura-web/lib/boot.js` (read only).

## Global Constraints

- JavaScript only. No web view. No Kotlin module.
- Read `DESIGN.md` and use `design-system` and `ui-styling` before UI code. No colour literals outside `src/theme/tokens.js`.
- Aurora: bg `#060A18`, glow `#122457`, cyan `#22D3EE`, blue `#3B82F6`, indigo `#818CF8`, pink `#E879F9`, ink `#EAF4FF`, dim `#8EA3C4`. No amber.
- Length 13 s. Status copy: `AURA online`, `AURA offline`, `Connecting…`.
- No Start, Replay, Pause or Mute buttons, no subtitle. Sound only, no spoken greeting.
- All backend calls go through `src/services/api.js`.
- Run commands from `AURA/`.

## Review Focus

1. Sound file fails to load: animation runs silently, no crash (Task 4).
2. App sent to background mid-opening, then resumed: sound does not restart, finished scene shows (Task 4).
3. Short or wide screen: panels do not overlap the rings (Task 2).
4. Retry tapped repeatedly: only one health check runs at a time (Task 5).
5. Large system font: error message and Retry stay on screen and readable (Task 5).

---

### Task 1: Libraries build on this project (stop here if they don't)

**Files:** Modify `package.json`, `babel.config.js`. Commit also `AURA_OPENING_ANIMATION.md`, the spec, this plan and the preview.

- [ ] **Step 1:** `npm install @shopify/react-native-skia@2.14.0 react-native-reanimated@4.9.0 react-native-worklets@0.15.0 react-native-sound@0.13.0`. If Skia has a postinstall step, confirm it ran.
- [ ] **Step 2:** Add `plugins: ['react-native-worklets/plugin']` to `babel.config.js` (must stay last).
- [ ] **Step 3:** `.\aura.bat start`. Expected: `BUILD SUCCESSFUL` and the current screen still shows "Backend connected". If Metro was already running, restart it with `npm start -- --reset-cache`.
- [ ] **Step 4:** `npx jest`. Expected: 5 passed.
- [ ] **Step 5:** If any step fails on a version or native build error, **stop and report**; do not swap libraries. Otherwise commit: `build: add Skia, Reanimated and sound libraries`.

### Task 2: Timeline, layout and tokens

**Files:** Create `src/theme/tokens.js`, `src/boot/timeline.js`, `src/boot/layout.js`, `__tests__/boot.test.js`.

**Interfaces (produces):**
- `colors` (brand tokens from `DESIGN.md`) and `aurora` `{bg, glow, cyan, blue, indigo, pink, ink, dim}`.
- `BUILD_SECONDS = 13`; `statusLabel(status: 'checking'|'ok'|'error'|'retrying'): string`.
- `getLayout(width, height)` returns `{scale, viewW, viewH, cx, cy, topPanelY, bottomPanelY, statusY, frameY}` with `scale = min(width/412, height/860)`, `viewW = width/scale`, `viewH = height/scale`, `cx = viewW/2`, `cy = viewH*0.47`, `topPanelY = 82`, `bottomPanelY = viewH-255`, `statusY = viewH-85`, `frameY = viewH-43`.

- [ ] **Step 1: Failing tests**

```js
test('status wording', () => {
  expect(statusLabel('ok')).toBe('AURA online');
  expect(statusLabel('error')).toBe('AURA offline');
  expect(statusLabel('checking')).toBe('Connecting…');
  expect(statusLabel('retrying')).toBe('Connecting…');
});
test.each([[412, 915], [360, 640], [800, 1000]])('panels clear the rings at %ix%i', (w, h) => {
  const l = getLayout(w, h);
  expect(l.topPanelY + 124).toBeLessThan(l.cy - 166);
  expect(l.bottomPanelY).toBeGreaterThan(l.cy + 166);
});
```

- [ ] **Step 2:** `npx jest boot` fails (modules missing).
- [ ] **Step 3:** Implement the three modules.
- [ ] **Step 4:** `npx jest boot` passes. Commit: `feat: add opening timeline, layout and theme tokens`.

### Task 3: Native drawing

**Files:** Create `src/boot/geometry.js`, `src/boot/drawScene.js`; extend `__tests__/boot.test.js`.

**Interfaces:**
- Consumes: `getLayout`, `aurora`, `statusLabel`.
- Produces: `NODES` (110 `[x,y,z]`), `LINKS` (pairs closer than 0.42), `getWires(layout)`; worklet `drawScene(canvas, t, {layout, label, fonts})`.

- [ ] **Step 1: Failing tests**

```js
test('sphere', () => {
  expect(NODES).toHaveLength(110);
  NODES.forEach(p => expect(Math.hypot(...p)).toBeCloseTo(1));
  expect(LINKS.length).toBeGreaterThan(0);
});
test('side power lines start at the screen edges', () => {
  const l = getLayout(800, 1000);
  const starts = getWires(l).map(w => w[0][0]);
  expect(starts).toContain(0);
  expect(starts).toContain(l.viewW);
});
```

- [ ] **Step 2:** Run, see them fail.
- [ ] **Step 3:** Implement `geometry.js`, placing wire points relative to `cx`, `cy` and the edges (preview values are for 412 x 915).
- [ ] **Step 4:** Port the preview's `draw` to `drawScene` with Skia paints, paths, gradients and blur masks; every function it calls needs the `'worklet'` directive. Fonts: `matchFont` with family `monospace`.
- [ ] **Step 5:** `npx jest` passes. Commit: `feat: draw the opening scene with Skia` (visual check happens in Task 5).

### Task 4: AuraBoot component and sound

**Files:** Create `scripts/make-boot-sound.js`, `android/app/src/main/res/raw/aura_boot.wav`, `src/boot/sound.js`, `src/components/AuraBoot.js`, `__tests__/AuraBoot.test.js`.

**Interfaces:**
- Produces: `playBootSound(): () => void` (returns stop; never throws); default export `AuraBoot({status, onFinished})`, calling `onFinished()` exactly once, at 13 s or on tap.

- [ ] **Step 1:** Write the generator: render the notes of `soundPlan()` in `aura-web/lib/boot.js` (same frequencies, times, waveforms, exponential envelope and slides, master volume 0.7) to 16-bit mono 22050 Hz WAV, clipped to ±1. Copy the note list into the script.
- [ ] **Step 2:** `node scripts/make-boot-sound.js`. Expected: WAV of 14 to 15 s, under 1 MB. Play it once.
- [ ] **Step 3: Failing tests** (mock Skia, Reanimated and `../src/boot/sound`; `stop = jest.fn()`):
  - `tap skips`: press the node labelled `AURA opening`; `stop` and `onFinished` each called once.
  - `finishes alone`: after 13 s of fake timers, `onFinished` called once.
  - `background`: emit AppState `background`, then `active`; `stop` called, `playBootSound` still called only once, `onFinished` called once.
  - `reduce motion`: `isReduceMotionEnabled` resolves true; `onFinished` called at once, sound still played.
  - `sound failure` (test `sound.js` with `react-native-sound` load callback giving an error): returned stop does not throw.
- [ ] **Step 4:** Run, see them fail.
- [ ] **Step 5:** Implement. Check the `react-native-sound` 0.13 README for its current API first. The component fills the screen, hides the status bar until finished, keeps animating afterwards, pauses when not `active`, and is one accessible image labelled `AURA opening, <status label>`.
- [ ] **Step 6:** `npx jest` passes. Commit: `feat: add AuraBoot with sound, skip and reduce motion`.

### Task 5: Make it the home screen

**Files:** Modify `src/screens/HomeScreen.js`, `App.js`, `__tests__/App.test.js`, `android/app/src/main/res/values/styles.xml`, `DESIGN.md`, `SPRINT_STATUS.md`; create `res/values/colors.xml`.

**Interfaces:** Consumes `AuraBoot`, `colors`, `aurora`, `checkBackendHealth()`.

- [ ] **Step 1: Failing tests** in `App.test.js` (mock `AuraBoot` to render its `status` and call `onFinished`): status `ok` when healthy; on failure, "Could not reach backend" and a `Retry` button appear only after finish; two quick presses of Retry call `checkBackendHealth` exactly once more.
- [ ] **Step 2:** Run, see them fail.
- [ ] **Step 3:** `HomeScreen` renders `AuraBoot` full screen, with error text (`colors.coral`) and Retry (minimum 48dp) over the bottom, inside safe-area insets. Announce status changes with `AccessibilityInfo.announceForAccessibility`. Remove the `SafeAreaView` wrapper from `App.js`, keep `SafeAreaProvider`.
- [ ] **Step 4:** Set `android:windowBackground` to `#060A18` via `colors.xml`.
- [ ] **Step 5:** `npx jest` and `npx eslint .` pass.
- [ ] **Step 6:** `.\aura.bat start` and check on the emulator: plays with sound; no white flash; tap skips; backend off shows offline and Retry; reduce motion on; largest font; frame rate acceptable (Perf Monitor). If slow, reduce glow first and report.
- [ ] **Step 7:** Add the Aurora colours and `AuraBoot` to `DESIGN.md`; add a ticked "Opening animation (extra)" line to `SPRINT_STATUS.md` only after Ankit confirms it on screen. Commit: `feat: open AURA with the start-up animation`.
