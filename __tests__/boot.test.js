import { BUILD_SECONDS, statusLabel } from '../src/boot/timeline';
import { getLayout } from '../src/boot/layout';
import { NODES, LINKS, getWires } from '../src/boot/geometry';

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

test('sphere has 110 linked points on its surface', () => {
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
