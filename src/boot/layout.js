// The scene is designed for a 412 wide screen; panels hang from the top and bottom.
export function getLayout(width, height) {
  const scale = Math.min(width / 412, height / 860);
  const viewW = width / scale;
  const viewH = height / scale;
  return {
    scale,
    viewW,
    viewH,
    cx: viewW / 2,
    cy: viewH * 0.47,
    topPanelY: 82,
    bottomPanelY: viewH - 255,
    statusY: viewH - 85,
    frameY: viewH - 43,
  };
}
