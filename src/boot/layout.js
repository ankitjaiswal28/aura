// The scene is designed for a 412 wide screen; panels hang from the top and bottom.
export function getLayout(width, height, topInset = 0) {
  const scale = Math.min(width / 412, height / 860);
  const viewW = width / scale;
  const viewH = height / scale;
  // Keep the compass clear of the camera cutout.
  const compassY = Math.max(44, topInset / scale + 14);
  return {
    scale,
    viewW,
    viewH,
    cx: viewW / 2,
    cy: viewH * 0.47,
    compassY,
    topPanelY: Math.max(82, compassY + 32),
    bottomPanelY: viewH - 255,
    statusY: viewH - 85,
    frameY: viewH - 43,
  };
}
