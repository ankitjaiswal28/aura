/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { checkBackendHealth } from '../src/services/api';

jest.mock('../src/services/api', () => ({
  checkBackendHealth: jest.fn(),
}));

// The real provider renders nothing until the device reports its insets.
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

async function renderApp() {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
  return JSON.stringify(renderer.toJSON());
}

test('shows connected when the health check succeeds', async () => {
  checkBackendHealth.mockResolvedValue({ status: 'ok' });

  const screen = await renderApp();

  expect(screen).toContain('Backend connected');
  expect(screen).not.toContain('Could not reach backend');
});

test('shows an error when the health check fails', async () => {
  checkBackendHealth.mockRejectedValue(new Error('down'));

  const screen = await renderApp();

  expect(screen).toContain('Could not reach backend');
  expect(screen).not.toContain('Backend connected');
});
