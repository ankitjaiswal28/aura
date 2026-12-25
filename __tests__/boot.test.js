import { BUILD_SECONDS, statusLabel } from '../src/boot/timeline';
import { getLayout } from '../src/boot/layout';

test('the opening lasts 13 seconds', () => {
  expect(BUILD_SECONDS).toBe(13);
});

test('status wording', () => {
  expect(statusLabel('ok')).toBe('AURA online');
  expect(statusLabel('error')).toBe('AURA offline');
  expect(statusLabel('checking')).toBe('Connecting…');
  expect(statusLabel('retrying')).toBe('Connecting…');
});

test.each([
  [412, 915],
  [360, 640],
  [800, 1000],
])('panels clear the rings at %ix%i', (w, h) => {
  const l = getLayout(w, h);
  expect(l.topPanelY + 124).toBeLessThan(l.cy - 166);
  expect(l.bottomPanelY).toBeGreaterThan(l.cy + 166);
});
