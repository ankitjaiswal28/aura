import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { AccessibilityInfo, Animated } from 'react-native';
import AuraCore from '../src/components/AuraCore';

afterEach(() => jest.restoreAllMocks());

async function render(reduceMotion) {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduceMotion);
  const start = jest.fn();
  const stop = jest.fn();
  jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop });
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<AuraCore />);
  });
  return { renderer, start, stop };
}

test('the core moves, and stops when it leaves the screen', async () => {
  const { renderer, start, stop } = await render(false);
  expect(start).toHaveBeenCalled();
  ReactTestRenderer.act(() => renderer.unmount());
  expect(stop).toHaveBeenCalled();
});

test('the core holds still when reduce motion is on', async () => {
  const { start } = await render(true);
  expect(start).not.toHaveBeenCalled();
});
