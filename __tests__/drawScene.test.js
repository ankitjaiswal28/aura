import { drawScene } from '../src/boot/drawScene';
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
