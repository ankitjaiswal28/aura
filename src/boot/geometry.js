// Points spread evenly over a sphere, linked to their close neighbours.
export const NODES = Array.from({ length: 110 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 110;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r];
});

export const LINKS = NODES.flatMap((p, i) =>
  NODES.slice(i + 1).flatMap((q, k) =>
    Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.42 ? [[i, i + 1 + k]] : [],
  ),
);

// Power lines run from the screen edges to the outer ring.
// The last three settings stretch the upright lines; the opening uses the defaults.
export function getWires({
  viewW,
  cx,
  cy,
  statusY,
  lineTop = 66,
  lineBottom = statusY - 32,
  lineGap = 168,
}) {
  'worklet';
  return [
    [[0, cy + 210], [cx - 156, cy + 210], [cx - 116, cy + 155], [cx - 76, cy + 90]],
    [[viewW, cy - 180], [cx + 164, cy - 180], [cx + 124, cy - 130], [cx + 84, cy - 80]],
    [[0, cy - 170], [cx - 166, cy - 170], [cx - 126, cy - 125], [cx - 86, cy - 82]],
    [[viewW, cy + 190], [cx + 164, cy + 190], [cx + 129, cy + 140], [cx + 84, cy + 85]],
    [[cx, lineTop], [cx, cy - lineGap]],
    [[cx, lineBottom], [cx, cy + lineGap]],
  ];
}
