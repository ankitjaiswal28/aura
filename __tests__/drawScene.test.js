import { drawCore, drawScene } from '../src/boot/drawScene';
import { getLayout } from '../src/boot/layout';

jest.mock('@shopify/react-native-skia', () => {
  const paint = () => ({
    setAntiAlias() {}, setColor() {}, setAlphaf() {}, setStyle() {}, setStrokeWidth() {},
    setMaskFilter() {}, setPathEffect() {},
  });
  return {
    BlurStyle: {},
    PaintStyle: {},
    Skia: {
      Paint: jest.fn(paint),
      Color: c => c,
      MaskFilter: { MakeBlur: () => ({}) },
      PathEffect: { MakeDash: () => ({}) },
    },
  };
});

const canvas = new Proxy({}, { get: () => () => {} });
const font = { measureText: () => ({ width: 10 }) };
const scene = { layout: getLayout(412, 915), label: 'AURA online', fonts: { small: font, medium: font, large: font } };

test('drawing the same moment again creates no new paints', () => {
  const { Skia } = require('@shopify/react-native-skia');
  drawScene(canvas, 13, scene);
  Skia.Paint.mockClear();
  drawScene(canvas, 13, scene);
  expect(Skia.Paint).not.toHaveBeenCalled();
});

test('the compass sits below the camera cutout', () => {
  expect(getLayout(412, 915).compassY).toBe(44);
  const layout = getLayout(412, 915, 50);
  expect(layout.compassY).toBeGreaterThanOrEqual(50 / layout.scale + 12);
  expect(layout.topPanelY).toBeGreaterThanOrEqual(layout.compassY + 30);
});

test('the opening cards name what AURA can do', () => {
  const words = [];
  const recorder = new Proxy(
    {},
    { get: (_, name) => (name === 'drawText' ? value => words.push(value) : () => {}) },
  );
  drawScene(recorder, 13, scene);
  ['Hold and talk', 'Hindi + English', 'See your words', 'Hear the answer'].forEach(title =>
    expect(words).toContain(title),
  );
  expect(words).not.toContain('Radar');
});

test('the home core is the turning sphere and its rings', () => {
  const drawn = [];
  const recorder = new Proxy({}, { get: (_, name) => () => drawn.push(name) });
  drawCore(recorder, 13, 240);
  expect(drawn.filter(name => name === 'drawCircle').length).toBeGreaterThan(100);
  expect(drawn).toContain('drawArc');
  expect(drawn).not.toContain('drawText');
});

test('the home scene is the opening without its cards', () => {
  const words = [];
  const recorder = new Proxy(
    {},
    { get: (_, name) => (name === 'drawText' ? value => words.push(value) : () => {}) },
  );
  drawScene(recorder, 13, { ...scene, cards: false });
  expect(words).toContain('AURA');
  // No scale bar across the top on home.
  expect(words).not.toContain('N');
  expect(words).not.toContain('Hold and talk');
});

test('the home core keeps pulsing, the opening still frame does not', () => {
  const radii = (t, cards) => {
    const found = [];
    const { cx, cy } = scene.layout;
    const recorder = new Proxy(
      {},
      {
        get: (_, name) =>
          name === 'drawCircle' ? (x, y, r) => x === cx && y === cy && found.push(r) : () => {},
      },
    );
    drawScene(recorder, t, { ...scene, cards });
    return found;
  };
  expect(radii(14, false)).not.toEqual(radii(14.5, false));
  expect(radii(14, true)).toEqual(radii(14.5, true));
});

test('on home the yellow ripples travel past the edges of the mark', () => {
  const widest = cards => {
    let max = 0;
    const recorder = new Proxy(
      {},
      {
        get: (_, name) =>
          name === 'drawCircle' ? (x, y, r) => (max = Math.max(max, r)) : () => {},
      },
    );
    drawScene(recorder, 15, { ...scene, cards });
    return max;
  };
  expect(widest(false)).toBeGreaterThan(scene.layout.viewW / 2);
  expect(widest(true)).toBeLessThan(scene.layout.viewW / 2);
});

test('home blinks dots in every corner and draws no graphs', () => {
  const { viewW, viewH } = scene.layout;
  const seen = cards => {
    const corners = new Set();
    let rects = 0;
    const recorder = new Proxy(
      {},
      {
        get: (_, name) => (x, y, r) => {
          if (name === 'drawRect') rects++;
          if (name !== 'drawCircle' || r < 1.6 || r > 4) return;
          const side = x < viewW * 0.25 ? 'left' : x > viewW * 0.75 ? 'right' : '';
          const end = y < viewH * 0.2 ? 'top' : y > viewH * 0.8 ? 'bottom' : '';
          if (side && end) corners.add(`${end} ${side}`);
        },
      },
    );
    for (let t = 14; t < 17; t += 0.5) drawScene(recorder, t, { ...scene, cards });
    return { corners: corners.size, rects };
  };
  expect(seen(false)).toEqual({ corners: 4, rects: 6 });
  expect(seen(true).corners).toBe(0);
});
