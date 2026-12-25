/**
 * @format
 */

import React from 'react';
import { StatusBar } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { checkBackendHealth } from '../src/services/api';

jest.mock('../src/services/api', () => ({
  checkBackendHealth: jest.fn(),
  openVoice: jest.fn(),
}));
jest.mock('../src/native/NativeAuraAudio', () => ({ cancel: jest.fn(), stopPlayback: jest.fn() }));

// The real provider renders nothing until the device reports its insets.
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

// Stands in for the Skia scene: exposes its status and lets a test finish it.
jest.mock('../src/components/AuraBoot', () => 'AuraBoot');
jest.mock('../src/components/AuraCore', () => 'AuraCore');
jest.mock('../src/components/AuraScene', () => 'AuraScene');

let renderer;

async function renderApp() {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
}

const boot = () => renderer.root.findByType('AuraBoot');
const screen = () => JSON.stringify(renderer.toJSON());
const finishOpening = () => ReactTestRenderer.act(async () => boot().props.onFinished());
const retryButton = () => renderer.root.find(n => n.props.testID === 'retry' && n.props.onPress);

afterEach(() => {
  ReactTestRenderer.act(() => renderer.unmount());
  checkBackendHealth.mockReset();
});

test('tells the scene the backend is online', async () => {
  checkBackendHealth.mockResolvedValue({ status: 'ok' });
  await renderApp();

  expect(boot().props.status).toBe('ok');
});

test('after the opening a plain AURA screen replaces the animation', async () => {
  checkBackendHealth.mockResolvedValue({ status: 'ok' });
  await renderApp();
  await finishOpening();

  expect(renderer.root.findAllByType('AuraBoot')).toHaveLength(0);
  expect(screen()).toContain('AURA online');
  // Home shows it as a small icon, read out by name.
  const icon = renderer.root.find(n => n.type === 'View' && n.props.testID === 'net');
  expect(icon.props.accessibilityLabel).toBe('AURA online');
  expect(screen()).not.toContain('Could not reach backend');
  expect(renderer.root.findAllByType('AuraScene')).toHaveLength(1);
  expect(screen()).toMatch(/Good (morning|afternoon|evening)/);
  // Full screen, like the opening.
  expect(renderer.root.findByType(StatusBar).props.hidden).toBe(true);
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
  expect(screen()).toContain('Checking…');
});

test('the offline panel still says AURA offline', async () => {
  checkBackendHealth.mockRejectedValue(new Error('down'));
  await renderApp();
  await finishOpening();

  expect(screen()).toContain('AURA offline');
});
