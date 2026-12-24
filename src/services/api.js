/**
 * Central place for all backend calls.
 * Change API_BASE_URL when moving from local dev to your deployed VPS.
 *
 * NOTE: On a physical Android device or emulator, "localhost" refers to the
 * device itself, not your PC. Use your PC's local network IP instead, e.g.
 * "http://192.168.1.x:11023". Android emulator specifically can use
 * "http://10.0.2.2:11023" to reach your PC's localhost.
 */

export const API_BASE_URL = 'http://10.0.2.2:11023';

const REQUEST_TIMEOUT_MS = 8000;

// Android's fetch has no timeout of its own, so every backend call goes
// through here. The timer also covers reading the response body.
async function request(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Backend request ${path} failed: ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function checkBackendHealth() {
  return request('/health');
}
