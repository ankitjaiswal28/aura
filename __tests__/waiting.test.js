/**
 * What the user sees while waiting for AURA's first words.
 */
import React from 'react';
import { Animated } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';

import ChatList from '../src/components/ChatList';
import { ERROR_TEXT } from '../src/voice/conversation';

const shown = async props => {
  let tree;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<ChatList messages={[]} {...props} />);
  });
  const output = JSON.stringify(tree.toJSON());
  await ReactTestRenderer.act(async () => tree.unmount());
  return output;
};

afterEach(() => jest.restoreAllMocks());

test('shows a waiting line with dots until the reply starts', async () => {
  const sent = await shown({ pending: true });
  expect(sent).toContain('Turning your voice into text');
  expect(sent).toContain('typing-dots');

  const heard = await shown({ pending: true, messages: [{ id: 1, role: 'user', text: 'hi' }] });
  expect(heard).toContain('Thinking');

  const replying = await shown({ pending: false, messages: [{ id: 2, role: 'aura', text: 'Hello' }] });
  expect(replying).not.toContain('typing-dots');
  expect(await shown({ pending: false })).not.toContain('typing-dots');
});

test('keeps the dots still with reduce motion on', async () => {
  const loop = jest.spyOn(Animated, 'loop');
  const { AccessibilityInfo } = require('react-native');
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await shown({ pending: true });
  expect(loop).not.toHaveBeenCalled();
});

test('the app speaks English in its own messages', () => {
  expect(Object.values(ERROR_TEXT).join(' ')).not.toMatch(/[ऀ-ॿ]/);
});
