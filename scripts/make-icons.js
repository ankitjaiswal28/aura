/* eslint-env node */
/* eslint-disable no-bitwise -- PNG checksums need bit operations. */
// Writes the AURA launcher icons. Run from AURA/: node scripts/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RES = path.join(__dirname, '../android/app/src/main/res');
const BG = '#121212';
const BLUE = '#4285F4';
const SKY = '#8AB4F8';
const YELLOW = '#FBBC05';

// Sizes are in the 108 unit square of an Android adaptive icon.
const RING = { radius: 27, width: 4.5 };
const ARCS = { radius: 19, width: 3, sweep: 80 };
const CORE = 8.5;
const GLOW = 17;

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

// Adaptive icon (Android 8 and later): vector foreground on a plain background.
function circle(r) {
  return `M54,${54 - r}a${r},${r} 0 1,1 0,${2 * r}a${r},${r} 0 1,1 0,${-2 * r}z`;
}

function arc(r, from, sweep) {
  const at = degrees => {
    const a = (degrees * Math.PI) / 180;
    return `${(54 + r * Math.cos(a)).toFixed(2)},${(54 + r * Math.sin(a)).toFixed(2)}`;
  };
  return `M${at(from)}A${r},${r} 0 0,1 ${at(from + sweep)}`;
}

const arcStarts = [-130, -10, 110];

write(
  path.join(RES, 'drawable/ic_launcher_foreground.xml'),
  `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp" android:height="108dp"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:pathData="${circle(GLOW)}">
        <aapt:attr name="android:fillColor">
            <gradient android:type="radial" android:centerX="54" android:centerY="54"
                android:gradientRadius="${GLOW}"
                android:startColor="#99FBBC05" android:endColor="#00FBBC05" />
        </aapt:attr>
    </path>
    <path android:pathData="${circle(RING.radius)}"
        android:strokeColor="${BLUE}" android:strokeWidth="${RING.width}" />
    <path android:pathData="${arcStarts.map(a => arc(ARCS.radius, a, ARCS.sweep)).join('')}"
        android:strokeColor="${SKY}" android:strokeWidth="${ARCS.width}" />
    <path android:pathData="${circle(CORE)}" android:fillColor="${YELLOW}" />
</vector>
`,
);
write(
  path.join(RES, 'values/ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${BG}</color>
</resources>
`,
);
for (const name of ['ic_launcher', 'ic_launcher_round']) {
  write(
    path.join(RES, `mipmap-anydpi-v26/${name}.xml`),
    `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`,
  );
}

// PNGs for Android 7, showing the middle 72 units of the same drawing.
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function colourAt(x, y) {
  const d = Math.hypot(x - 54, y - 54);
  let c = rgb(BG);
  if (d < GLOW) c = mix(c, rgb(YELLOW), 0.6 * (1 - d / GLOW));
  if (Math.abs(d - RING.radius) <= RING.width / 2) c = rgb(BLUE);
  const angle = (Math.atan2(y - 54, x - 54) * 180) / Math.PI;
  const onArc = arcStarts.some(from => (angle - from + 720) % 360 <= ARCS.sweep);
  if (onArc && Math.abs(d - ARCS.radius) <= ARCS.width / 2) c = rgb(SKY);
  if (d <= CORE) c = rgb(YELLOW);
  return c;
}

function inside(x, y, round) {
  if (round) return Math.hypot(x - 54, y - 54) <= 36;
  const corner = 12;
  const dx = Math.max(Math.abs(x - 54) - (34 - corner), 0);
  const dy = Math.max(Math.abs(y - 54) - (34 - corner), 0);
  return Math.hypot(dx, dy) <= corner;
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  let crc = 0xffffffff;
  for (const byte of body) crc = CRC[(crc ^ byte) & 255] ^ (crc >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, out.length - 4);
  return out;
}

function png(size, round) {
  const n = 4; // samples per pixel side, for smooth edges
  const rows = Buffer.alloc((size * 4 + 1) * size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const sum = [0, 0, 0];
      let hits = 0;
      for (let s = 0; s < n * n; s++) {
        const x = 18 + ((px + ((s % n) + 0.5) / n) * 72) / size;
        const y = 18 + ((py + (Math.floor(s / n) + 0.5) / n) * 72) / size;
        if (!inside(x, y, round)) continue;
        colourAt(x, y).forEach((v, i) => (sum[i] += v));
        hits++;
      }
      const at = py * (size * 4 + 1) + 1 + px * 4;
      sum.forEach((v, i) => (rows[at + i] = hits ? Math.round(v / hits) : 0));
      rows[at + 3] = Math.round((255 * hits) / (n * n));
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [density, size] of Object.entries(sizes)) {
  write(path.join(RES, `mipmap-${density}/ic_launcher.png`), png(size, false));
  write(path.join(RES, `mipmap-${density}/ic_launcher_round.png`), png(size, true));
}

// Animated splash icon (Android 12 and later): the centre lights up, the arcs turn
// in and the ring draws itself. Android allows about one second for this.
const animate = (name, from, to, duration, delay = 0) =>
  `            <objectAnimator android:propertyName="${name}" android:valueType="floatType"
                android:valueFrom="${from}" android:valueTo="${to}"
                android:duration="${duration}" android:startOffset="${delay}"
                android:interpolator="@android:interpolator/fast_out_slow_in" />
`;

const target = (name, ...animators) => `    <target android:name="${name}">
        <aapt:attr name="android:animation">
            <set>
${animators.join('')}            </set>
        </aapt:attr>
    </target>
`;

write(
  path.join(RES, 'drawable/splash_icon.xml'),
  `<animated-vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt">
    <aapt:attr name="android:drawable">
        <vector android:width="288dp" android:height="288dp"
            android:viewportWidth="108" android:viewportHeight="108">
            <path android:name="ring" android:pathData="${circle(RING.radius)}"
                android:strokeColor="${BLUE}" android:strokeWidth="${RING.width}"
                android:trimPathEnd="0" />
            <group android:name="arcs" android:pivotX="54" android:pivotY="54">
                <path android:name="arc" android:pathData="${arcStarts.map(a => arc(ARCS.radius, a, ARCS.sweep)).join('')}"
                    android:strokeColor="${SKY}" android:strokeWidth="${ARCS.width}"
                    android:strokeAlpha="0" />
            </group>
            <group android:name="core" android:pivotX="54" android:pivotY="54"
                android:scaleX="0" android:scaleY="0">
                <path android:pathData="${circle(CORE)}" android:fillColor="${YELLOW}" />
            </group>
        </vector>
    </aapt:attr>
${target('core', animate('scaleX', 0, 1, 300), animate('scaleY', 0, 1, 300))}${target('arc', animate('strokeAlpha', 0, 1, 350, 150))}${target('arcs', animate('rotation', -180, 0, 850, 150))}${target('ring', animate('trimPathEnd', 0, 1, 700, 250))}</animated-vector>
`,
);

// Shown while JavaScript loads: the finished mark, arcs turning and centre pulsing.
const forever = (name, from, to, duration, repeatMode, interpolator) =>
  `            <objectAnimator android:propertyName="${name}" android:valueType="floatType"
                android:valueFrom="${from}" android:valueTo="${to}"
                android:duration="${duration}" android:repeatCount="infinite"
                android:repeatMode="${repeatMode}"
                android:interpolator="@android:interpolator/${interpolator}" />
`;

write(
  path.join(RES, 'drawable/splash_loop.xml'),
  `<animated-vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt">
    <aapt:attr name="android:drawable">
        <vector android:width="288dp" android:height="288dp"
            android:viewportWidth="108" android:viewportHeight="108">
            <path android:pathData="${circle(RING.radius)}"
                android:strokeColor="${BLUE}" android:strokeWidth="${RING.width}" />
            <group android:name="arcs" android:pivotX="54" android:pivotY="54">
                <path android:pathData="${arcStarts.map(a => arc(ARCS.radius, a, ARCS.sweep)).join('')}"
                    android:strokeColor="${SKY}" android:strokeWidth="${ARCS.width}" />
            </group>
            <group android:name="core" android:pivotX="54" android:pivotY="54">
                <path android:pathData="${circle(CORE)}" android:fillColor="${YELLOW}" />
            </group>
        </vector>
    </aapt:attr>
${target('arcs', forever('rotation', 0, 360, 1600, 'restart', 'linear'))}${target('core', forever('scaleX', 1, 1.3, 600, 'reverse', 'accelerate_decelerate'), forever('scaleY', 1, 1.3, 600, 'reverse', 'accelerate_decelerate'))}</animated-vector>
`,
);
