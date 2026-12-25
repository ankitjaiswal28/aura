// Draws one frame of the opening, `t` seconds after start, on a Skia canvas.
// Everything here runs as a worklet on the UI thread.
import { BlurStyle, PaintStyle, Skia } from '@shopify/react-native-skia';

import { colors } from '../theme/tokens';
import { LINKS, NODES, getWires } from './geometry';

const TAU = Math.PI * 2;

function clamp(x) {
  'worklet';
  return Math.min(1, Math.max(0, x));
}

function ease(x) {
  'worklet';
  return 1 - Math.pow(1 - clamp(x), 3);
}

// Paints are kept between frames: making hundreds per frame drops the frame rate.
// Never change a returned paint; ask for the variant you need.
function paintOf(color, alpha = 1, width = 0, blur = 0, dashed = false) {
  'worklet';
  const step = Math.round(clamp(alpha) * 20);
  const key = `${color}|${step}|${width}|${blur}|${dashed}`;
  const cache = global.auraPaints || (global.auraPaints = {});
  if (cache[key]) return cache[key];
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  paint.setAlphaf(step / 20);
  if (width) {
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(width);
  }
  if (blur) paint.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blur, true));
  if (dashed) paint.setPathEffect(Skia.PathEffect.MakeDash([2, 5], 0));
  cache[key] = paint;
  return paint;
}

function dot(canvas, x, y, radius, color, alpha = 1, glow = 0) {
  'worklet';
  if (glow) canvas.drawCircle(x, y, radius * 1.6, paintOf(color, alpha, 0, glow / 2));
  canvas.drawCircle(x, y, radius, paintOf(color, alpha));
}

// Draws the first `fraction` of a polyline and returns where it ends.
function polyline(canvas, points, fraction, paint) {
  'worklet';
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  let left = total * clamp(fraction);
  let head = points[0];
  for (let i = 1; i < points.length && left > 0; i++) {
    const a = points[i - 1];
    const b = points[i];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = length ? Math.min(1, left / length) : 1;
    head = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    canvas.drawLine(a[0], a[1], head[0], head[1], paint);
    left -= length;
  }
  return head;
}

function arc(canvas, cx, cy, radius, from, sweep, paint) {
  'worklet';
  const degrees = 360 / TAU;
  const oval = { x: cx - radius, y: cy - radius, width: radius * 2, height: radius * 2 };
  canvas.drawArc(oval, (from * degrees) % 360, sweep * degrees, false, paint);
}

function write(canvas, value, x, y, font, color, alpha = 1, centred = true) {
  'worklet';
  const left = centred ? x - font.measureText(value).width / 2 : x;
  canvas.drawText(value, left, y, paintOf(color, alpha), font);
}

function card(canvas, x, y, width, height, radius, paint) {
  'worklet';
  canvas.drawRRect({ rect: { x, y, width, height }, rx: radius, ry: radius }, paint);
}

function background(canvas, t, { viewW, viewH }) {
  'worklet';
  canvas.drawRect({ x: 0, y: 0, width: viewW, height: viewH }, paintOf(colors.bg));
  for (let i = 0; i < 220; i++) {
    const alpha = 0.15 + 0.25 * Math.abs(Math.sin(t + i));
    dot(canvas, (i * 97.3) % viewW, (i * 53.7 + i * i * 1.9) % viewH, i % 7 ? 0.6 : 1.3, colors.ink, alpha);
  }
}

// Power lines run in, then keep carrying pulses.
function powerLines(canvas, t, layout) {
  'worklet';
  const wireColors = [colors.red, colors.yellow, colors.green, colors.blue, colors.blue, colors.blue];
  getWires(layout).forEach((wire, k) => {
    const color = wireColors[k];
    const paint = paintOf(color, 1, k ? 1.5 : 2.5);
    const f = (t - k * 0.3) / 2;
    if (f <= 0) return;
    const head = polyline(canvas, wire, f, paint);
    if (f < 1) {
      dot(canvas, head[0], head[1], 4, colors.ink, 1, 18);
      return;
    }
    const u = (t * 0.5 + k * 0.3) % 1;
    const s = Math.floor(u * (wire.length - 1));
    const v = u * (wire.length - 1) - s;
    dot(
      canvas,
      wire[s][0] + (wire[s + 1][0] - wire[s][0]) * v,
      wire[s][1] + (wire[s + 1][1] - wire[s][1]) * v,
      2.5,
      color,
      1,
      12,
    );
  });
}

function rings(canvas, t, { cx, cy }) {
  'worklet';
  if (t > 1.8) dot(canvas, cx, cy, 3 + 7 * ease(t - 1.8), colors.yellow, 1, 40);
  const list = [
    [100, colors.sky, 3, 0.9, 2.2],
    [118, colors.blue, 8, -0.6, 2.8],
    [144, colors.sky, 2, 0.4, 3.4],
    [166, colors.yellow, 2, -0.3, 4],
  ];
  list.forEach(([radius, color, width, speed, at], k) => {
    const f = ease((t - at) / 1.2);
    if (!f) return;
    const paint = paintOf(color, 1, width, 0, k === 1);
    if (k === 1) {
      // A full 360 degree arc draws nothing on some devices, so stop just short.
      arc(canvas, cx, cy, radius, t * speed, TAU * Math.min(f, 0.999), paint);
      return;
    }
    for (let n = 0; n < 3; n++) {
      const sweep = (TAU / 3) * (k === 3 ? 0.3 : 0.72) * f;
      arc(canvas, cx, cy, radius, t * speed + (n * TAU) / 3, sweep, paint);
    }
  });
}

// The neural sphere builds node by node and turns.
function sphere(canvas, t, { cx, cy }) {
  'worklet';
  const count = Math.floor(NODES.length * clamp((t - 4) / 3.5));
  if (!count) return;
  const cos = Math.cos(t * 0.5);
  const sin = Math.sin(t * 0.5);
  const points = NODES.slice(0, count).map(([x, y, z]) => [
    cx + (x * cos - z * sin) * 86,
    cy + y * 86,
    x * sin + z * cos,
  ]);
  LINKS.forEach(([i, j]) => {
    const a = points[i];
    const b = points[j];
    if (!a || !b) return;
    const link = paintOf(colors.blue, 0.2 + (0.25 * (a[2] + 1)) / 2, 0.7);
    canvas.drawLine(a[0], a[1], b[0], b[1], link);
  });
  points.forEach(([x, y, z], i) => {
    const accent = i % 11 === 0;
    dot(canvas, x, y, 2, accent ? colors.yellow : colors.blue, 0.35 + (0.65 * (z + 1)) / 2, accent ? 10 : 0);
  });
}

function bursts(canvas, t, { cx, cy }) {
  'worklet';
  const burst = ease((t - 7.4) / 1.4);
  if (!burst) return;
  for (let a = 0; a < 16; a++) {
    for (let k = 0; k < 4; k++) {
      const distance = 180 + k * 14 * burst;
      const angle = (a * TAU) / 16 + t * 0.12;
      dot(
        canvas,
        cx + Math.cos(angle) * distance,
        cy + Math.sin(angle) * distance,
        2.6 - k * 0.4,
        a % 2 ? colors.sky : colors.blue,
        burst * (1 - k * 0.2) * (0.6 + 0.4 * Math.sin(t * 5 - k)),
      );
    }
  }
}

// Compass scale on top, frame line along the bottom.
function frame(canvas, t, { cx, viewW, frameY, compassY }, fonts) {
  'worklet';
  const f = ease(t - 8.8);
  if (!f) return;
  const low = [
    [16, frameY],
    [cx - 96, frameY],
    [cx - 76, frameY + 16],
    [cx + 76, frameY + 16],
    [cx + 96, frameY],
    [viewW - 16, frameY],
  ];
  polyline(canvas, low, f, paintOf(colors.blue, 1, 2));
  const thin = paintOf(colors.blue, 1, 1);
  polyline(canvas, [[cx - 166, compassY + 8], [cx + 166, compassY + 8]], f, thin);
  for (let i = 0; i <= 30 * f; i++) {
    const x = cx - 166 + i * 11.06;
    canvas.drawLine(x, compassY + 8, x, compassY + 8 + (i % 5 ? 5 : 11), thin);
  }
  write(canvas, 'N', cx, compassY, fonts.small, colors.dim);
}

// Decoration, not real data.
function panel(canvas, t, x, y, at, title, fonts, body) {
  'worklet';
  const f = ease((t - at) / 0.6);
  if (!f) return;
  const top = y + (1 - f) * 24;
  card(canvas, x, top, 182, 124, 12, paintOf(colors.panel, 0.4 * f));
  card(canvas, x, top, 182, 124, 12, paintOf(colors.blue, f, 0.8));
  if (f <= 0.8) return;
  write(canvas, title, x + 12, y + 20, fonts.small, colors.dim, f, false);
  body(x, y);
}

function panels(canvas, t, { cx, topPanelY, bottomPanelY }, fonts) {
  'worklet';
  const left = cx - 190;
  const right = cx + 8;
  panel(canvas, t, left, topPanelY, 9.4, 'Activity', fonts, (x, y) => {
    'worklet';
    const paint = paintOf(colors.green);
    for (let i = 0; i < 14; i++) {
      const h = 16 + 62 * Math.abs(Math.sin(t * 2 + i * 0.8));
      canvas.drawRect({ x: x + 13 + i * 11.5, y: y + 112 - h, width: 6, height: h }, paint);
    }
  });
  panel(canvas, t, right, topPanelY, 9.9, 'Signal', fonts, (x, y) => {
    'worklet';
    const paint = paintOf(colors.yellow);
    for (let i = 0; i < 78; i++) {
      const h = 2 + 60 * Math.abs(Math.sin(t * 6 + i * 0.55) * Math.sin(i * 0.11 + t));
      canvas.drawRect({ x: x + 13 + i * 2, y: y + 72 - h / 2, width: 1.2, height: h }, paint);
    }
  });
  panel(canvas, t, left, bottomPanelY, 10.4, 'Radar', fonts, (x, y) => {
    'worklet';
    const rx = x + 91;
    const ry = y + 72;
    const circle = paintOf(colors.blue, 1, 1);
    canvas.drawCircle(rx, ry, 16, circle);
    canvas.drawCircle(rx, ry, 30, circle);
    canvas.drawCircle(rx, ry, 42, circle);
    canvas.drawLine(rx, ry, rx + Math.cos(t * 2) * 42, ry + Math.sin(t * 2) * 42, paintOf(colors.ink, 1, 1.5));
    dot(canvas, rx + 20, ry - 13, 3, colors.yellow, 1, 8);
  });
  panel(canvas, t, right, bottomPanelY, 10.9, 'Data flow', fonts, (x, y) => {
    'worklet';
    [colors.sky, colors.blue, colors.yellow].forEach((color, k) => {
      const points = [];
      for (let i = 0; i < 21; i++) {
        points.push([x + 12 + i * 7.9, y + 48 + k * 25 + Math.sin(i * 0.7 + t * 3 + k * 2) * 10]);
      }
      polyline(canvas, points, 1, paintOf(color, 1, 1.5));
    });
  });
}

// The name and the backend status, with one shockwave.
function heading(canvas, t, { cx, cy, statusY }, label, fonts) {
  'worklet';
  const on = clamp((t - 11.6) / 0.8);
  if (!on) return;
  card(canvas, cx - 72, cy - 26, 144, 50, 14, paintOf(colors.bg, on * 0.8));
  dot(canvas, cx, cy, 14, colors.yellow, on * 0.45, 28);
  write(canvas, 'AURA', cx, cy + 13, fonts.large, colors.ink, on);
  write(canvas, label, cx, statusY, fonts.medium, colors.ink, on);
  // The wave is gone by 13 s, so the finished still frame has no stray ring.
  const wave = clamp((t - 11.6) / 1.4);
  if (wave < 1) {
    canvas.drawCircle(cx, cy, 90 + wave * 400, paintOf(colors.yellow, 1 - wave, 2));
  }
}

export function drawScene(canvas, t, { layout, label, fonts }) {
  'worklet';
  canvas.save();
  canvas.scale(layout.scale, layout.scale);
  background(canvas, t, layout);
  powerLines(canvas, t, layout);
  rings(canvas, t, layout);
  sphere(canvas, t, layout);
  bursts(canvas, t, layout);
  frame(canvas, t, layout, fonts);
  panels(canvas, t, layout, fonts);
  heading(canvas, t, layout, label, fonts);
  canvas.restore();
}
