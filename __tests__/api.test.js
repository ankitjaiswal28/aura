/**
 * @format
 */

import { API_BASE_URL, checkBackendHealth } from '../src/services/api';

afterEach(() => {
  jest.useRealTimers();
});

test('returns the health body from /health', async () => {
  global.fetch = jest.fn(() =>
    Promise.resolve({ ok: true, json: () => Promise.resolve({ status: 'ok' }) }),
  );

  await expect(checkBackendHealth()).resolves.toEqual({ status: 'ok' });
  expect(global.fetch.mock.calls[0][0]).toBe(`${API_BASE_URL}/health`);
});

test('rejects on a non-2xx response', async () => {
  global.fetch = jest.fn(() => Promise.resolve({ ok: false, status: 503 }));

  await expect(checkBackendHealth()).rejects.toThrow('503');
});

test('gives up when the backend does not answer within 8 seconds', async () => {
  jest.useFakeTimers();
  // Never answers; rejects only if the request is aborted, like real fetch.
  global.fetch = jest.fn(
    (url, options) =>
      new Promise((resolve, reject) => {
        options?.signal?.addEventListener('abort', () =>
          reject(new Error('Aborted')),
        );
      }),
  );

  const onError = jest.fn();
  checkBackendHealth().catch(onError);

  await jest.advanceTimersByTimeAsync(7999);
  expect(onError).not.toHaveBeenCalled();

  await jest.advanceTimersByTimeAsync(1);
  expect(onError).toHaveBeenCalled();
});
