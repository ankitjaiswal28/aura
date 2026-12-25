import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { AccessibilityInfo, AppState } from 'react-native';
import AuraBoot from '../src/components/AuraBoot';
import { playBootSound } from '../src/boot/sound';

jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Picture: 'Picture',
  createPicture: () => null,
  matchFont: () => ({}),
}));
jest.mock('react-native-reanimated', () => {
  const { useRef } = require('react');
  return {
    useSharedValue: value => useRef({ value }).current,
    useDerivedValue: () => null,
    useFrameCallback: () => ({ setActive: () => {} }),
  };
});
jest.mock('../src/boot/sound', () => ({ playBootSound: jest.fn() }));

let stop;
let appStateListener;
let renderer;
let onFinished;

beforeEach(() => {
  jest.useFakeTimers();
  stop = jest.fn();
  onFinished = jest.fn();
  playBootSound.mockReset().mockReturnValue(stop);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    appStateListener = listener;
    return { remove: () => {} };
  });
});

afterEach(() => {
  ReactTestRenderer.act(() => renderer.unmount());
  jest.useRealTimers();
});

async function render() {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<AuraBoot status="ok" onFinished={onFinished} />);
  });
}

const screen = () =>
  renderer.root.find(n => n.props.accessibilityLabel?.startsWith('AURA opening') && n.props.onPress);

test('a tap skips: sound stops and it finishes once', async () => {
  await render();
  await ReactTestRenderer.act(async () => screen().props.onPress());
  await ReactTestRenderer.act(async () => screen().props.onPress());
  await ReactTestRenderer.act(async () => jest.advanceTimersByTime(20000));
  expect(stop).toHaveBeenCalled();
  expect(onFinished).toHaveBeenCalledTimes(1);
});

test('it finishes by itself after 13 seconds and lets the sound ring out', async () => {
  await render();
  await ReactTestRenderer.act(async () => jest.advanceTimersByTime(12900));
  expect(onFinished).not.toHaveBeenCalled();
  await ReactTestRenderer.act(async () => jest.advanceTimersByTime(200));
  expect(onFinished).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();
});

test('going to the background stops the sound and does not replay it', async () => {
  await render();
  await ReactTestRenderer.act(async () => appStateListener('background'));
  await ReactTestRenderer.act(async () => appStateListener('active'));
  expect(stop).toHaveBeenCalled();
  expect(playBootSound).toHaveBeenCalledTimes(1);
  expect(onFinished).toHaveBeenCalledTimes(1);
});

test('reduce motion holds a still scene for the same time, with sound', async () => {
  AccessibilityInfo.isReduceMotionEnabled.mockResolvedValue(true);
  await render();
  expect(onFinished).not.toHaveBeenCalled();
  await ReactTestRenderer.act(async () => jest.advanceTimersByTime(13100));
  expect(onFinished).toHaveBeenCalledTimes(1);
  expect(playBootSound).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();
});

test('the screen reader label carries the backend status', async () => {
  await render();
  expect(screen().props.accessibilityLabel).toBe('AURA opening, AURA online');
});

test('an app already in the background at start stays silent', async () => {
  const before = AppState.currentState;
  AppState.currentState = 'background';
  await render();
  AppState.currentState = before;
  expect(stop).toHaveBeenCalled();
  expect(onFinished).toHaveBeenCalledTimes(1);
});

test('leaving after a natural finish lets the sound ring out', async () => {
  await render();
  await ReactTestRenderer.act(async () => jest.advanceTimersByTime(13100));
  ReactTestRenderer.act(() => renderer.unmount());
  expect(stop).not.toHaveBeenCalled();
});
