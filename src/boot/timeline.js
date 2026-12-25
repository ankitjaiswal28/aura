// Seconds until everything is on screen.
export const BUILD_SECONDS = 13;

export function statusLabel(status) {
  if (status === 'ok') return 'AURA online';
  if (status === 'error') return 'AURA offline';
  return 'Connecting…';
}
