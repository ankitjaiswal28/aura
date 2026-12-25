import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { AccessibilityInfo } from 'react-native';
import AuraCore from '../src/components/AuraCore';

const mockValues = [];
let mockFrame;

jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Picture: 'Picture',
  createPicture: () => null,
}));
jest.mock('react-native-reanimated', () => {
  const { useRef } = require('react');
  return {
    useSharedValue: value => {
      const ref = useRef(null);
      if (!ref.current) {
        ref.current = { value };
        mockValues.push(ref.current);
      }
      return ref.current;
    },
    useDerivedValue: () => null,
    useFrameCallback: callback => {
      mockFrame = callback;
    },
  };
});
jest.mock('../src/boot/drawScene', () => ({ drawCore: () => {} }));

afterEach(() => jest.restoreAllMocks());

// Returns the drawing clock before and after one tenth of a second.
async function play(reduceMotion) {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduceMotion);
  mockValues.length = 0;
  await ReactTestRenderer.act(async () => {
    ReactTestRenderer.create(<AuraCore />);
  });
  const time = mockValues[0];
  const before = time.value;
  mockFrame({ timeSincePreviousFrame: 100 });
  return [before, time.value];
}

test('the core moves', async () => {
  const [before, after] = await play(false);
  expect(after).toBeGreaterThan(before);
});

test('the core holds still when reduce motion is on', async () => {
  const [before, after] = await play(true);
  expect(after).toBe(before);
});
