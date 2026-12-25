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

// Stands in for the Skia scene: exposes its status and lets a test finish it.
jest.mock('../src/components/AuraBoot', () => 'AuraBoot');

let renderer;

async function renderApp() {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
}

const boot = () => renderer.root.findByType('AuraBoot');
const screen = () => JSON.stringify(renderer.toJSON());
const finishOpening = () => ReactTestRenderer.act(async () => boot().props.onFinished());
const retryButton = () =>
  renderer.root.find(n => n.props.accessibilityRole === 'button' && n.props.onPress);

afterEach(() => checkBackendHealth.mockReset());

test('tells the scene the backend is online', async () => {
  checkBackendHealth.mockResolvedValue({ status: 'ok' });
  await renderApp();
  await finishOpening();

  expect(boot().props.status).toBe('ok');
  expect(screen()).not.toContain('Could not reach backend');
});

test('shows the error and Retry only after the opening', async () => {
  checkBackendHealth.mockRejectedValue(new Error('down'));
  await renderApp();

  expect(boot().props.status).toBe('error');
  expect(screen()).not.toContain('Could not reach backend');

  await finishOpening();

  expect(screen()).toContain('Could not reach backend');
  expect(screen()).toContain('Retry');
});

test('pressing Retry twice quickly starts only one check', async () => {
  checkBackendHealth.mockRejectedValueOnce(new Error('down'));
  checkBackendHealth.mockReturnValue(new Promise(() => {}));
  await renderApp();
  await finishOpening();

  const press = retryButton().props.onPress;
  await ReactTestRenderer.act(async () => {
    press();
    press();
  });

  expect(checkBackendHealth).toHaveBeenCalledTimes(2);
  expect(boot().props.status).toBe('retrying');
});

test('the offline panel still says AURA offline', async () => {
  checkBackendHealth.mockRejectedValue(new Error('down'));
  await renderApp();
  await finishOpening();

  expect(screen()).toContain('AURA offline');
});
