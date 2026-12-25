import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { AccessibilityInfo, AppState, PermissionsAndroid } from 'react-native';
import App from '../App';
import AuraAudio from '../src/native/NativeAuraAudio';
import { openVoice } from '../src/services/api';

jest.mock('../src/services/api', () => ({
  checkBackendHealth: jest.fn(() => Promise.resolve({ status: 'ok' })),
  openVoice: jest.fn(),
}));
jest.mock('../src/native/NativeAuraAudio', () => ({
  start: jest.fn(),
  stop: jest.fn(),
  cancel: jest.fn(),
  getLevel: jest.fn(),
  play: jest.fn(),
  stopPlayback: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../src/components/AuraBoot', () => 'AuraBoot');
jest.mock('../src/components/AuraCore', () => 'AuraCore');
jest.mock('../src/components/AuraScene', () => 'AuraScene');

const act = ReactTestRenderer.act;
let renderer;
let socket;
let appStateListeners;

beforeEach(async () => {
  jest.useFakeTimers();
  appStateListeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    appStateListeners.push(listener);
    return { remove: () => {} };
  });
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
  AuraAudio.start.mockReset().mockResolvedValue();
  AuraAudio.stop.mockReset().mockResolvedValue('UkVD');
  AuraAudio.play.mockReset().mockResolvedValue();
  AuraAudio.getLevel.mockReset().mockResolvedValue(0.5);
  AuraAudio.cancel.mockReset();
  AuraAudio.stopPlayback.mockReset();
  openVoice.mockReset().mockImplementation(handlers => {
    socket = { ...handlers, send: jest.fn(), close: jest.fn(), isOpen: () => true };
    return socket;
  });
  await act(async () => {
    renderer = ReactTestRenderer.create(<App />);
  });
  await act(async () => renderer.root.findByType('AuraBoot').props.onFinished());
});

afterEach(() => {
  act(() => renderer.unmount());
  jest.useRealTimers();
});

const button = () => renderer.root.find(n => n.props.testID === 'talk' && n.props.onPressIn);
const screen = () => JSON.stringify(renderer.toJSON());
const wait = ms => act(async () => jest.advanceTimersByTime(ms));
const pressIn = () => act(async () => button().props.onPressIn());
const pressOut = () => act(async () => button().props.onPressOut());
async function say(ms = 1500) {
  await pressIn();
  await wait(ms);
  await pressOut();
}
const receive = event => act(async () => socket.onEvent(event));

test('hold, speak, release: the recording is sent and the answer shown and played', async () => {
  await pressIn();
  expect(AuraAudio.start).toHaveBeenCalled();
  expect(screen()).toContain('Listening');
  await wait(1500);
  await pressOut();
  expect(socket.send).toHaveBeenCalledWith('UkVD');

  await receive({ type: 'transcript', text: 'क्या हाल है' });
  await receive({ type: 'reply_delta', text: 'सब बढ़िया।' });
  await act(async () => socket.onAudio('V0FW'));
  await receive({ type: 'done' });

  expect(screen()).toContain('क्या हाल है');
  expect(screen()).toContain('सब बढ़िया।');
  expect(AuraAudio.play).toHaveBeenCalledWith('V0FW');
  expect(button().props.disabled).toBe(false);
});

test('a second question uses the same connection', async () => {
  await say();
  await receive({ type: 'done' });
  await say();
  expect(openVoice).toHaveBeenCalledTimes(1);
  expect(socket.send).toHaveBeenCalledTimes(2);
});

test('a quick tap sends nothing and explains the button', async () => {
  await say(100);
  expect(AuraAudio.cancel).toHaveBeenCalled();
  expect(openVoice).not.toHaveBeenCalled();
  expect(screen()).toContain('Hold the button');
});

test('the button is off while the answer is coming', async () => {
  await say();
  expect(button().props.disabled).toBe(true);
});

test('recording stops by itself at 55 seconds, and releasing later sends nothing more', async () => {
  await pressIn();
  await wait(55100);
  expect(socket.send).toHaveBeenCalledTimes(1);
  await pressOut();
  expect(socket.send).toHaveBeenCalledTimes(1);
});

test('60 seconds of silence from the backend shows an error', async () => {
  await say();
  await wait(60100);
  expect(socket.close).toHaveBeenCalled();
  expect(screen()).toContain('No answer from the backend');
  expect(button().props.disabled).toBe(false);
});

test('a dropped connection shows an error and the next question reconnects', async () => {
  await say();
  await act(async () => socket.onClose());
  expect(screen()).toContain('No answer from the backend');
  await say();
  expect(openVoice).toHaveBeenCalledTimes(2);
});

test('the first press only asks for the microphone', async () => {
  PermissionsAndroid.check.mockResolvedValue(false);
  await say();
  expect(PermissionsAndroid.request).toHaveBeenCalled();
  expect(AuraAudio.start).not.toHaveBeenCalled();
  expect(screen()).toContain('Microphone is on');
});

test('a refused microphone says how to turn it on', async () => {
  PermissionsAndroid.check.mockResolvedValue(false);
  PermissionsAndroid.request.mockResolvedValue('denied');
  await say();
  expect(screen()).toContain('Microphone permission is needed');
});

test('going to the background drops the recording and stops the voice', async () => {
  await pressIn();
  await act(async () => appStateListeners.forEach(listener => listener('background')));
  expect(AuraAudio.cancel).toHaveBeenCalled();
  expect(AuraAudio.stopPlayback).toHaveBeenCalled();
  await pressOut();
  expect(openVoice).not.toHaveBeenCalled();
});

const appState = state => act(async () => appStateListeners.forEach(listener => listener(state)));

test('an answer that arrives while the app is in the background is shown but not spoken', async () => {
  await say();
  await appState('background');
  await receive({ type: 'reply_delta', text: 'सब बढ़िया।' });
  await act(async () => socket.onAudio('V0FW'));
  expect(AuraAudio.play).not.toHaveBeenCalled();
  expect(screen()).toContain('सब बढ़िया।');

  await appState('active');
  await act(async () => socket.onAudio('TkVY'));
  expect(AuraAudio.play).toHaveBeenCalledTimes(1);
  expect(AuraAudio.play).toHaveBeenCalledWith('TkVY');
});

test('a microphone that starts after the app has left does not leave the screen listening', async () => {
  let started;
  AuraAudio.start.mockReturnValue(new Promise(resolve => (started = resolve)));
  await pressIn();
  await appState('background');
  AuraAudio.cancel.mockClear();
  await act(async () => started());
  expect(screen()).not.toContain('Listening');
  expect(AuraAudio.cancel).toHaveBeenCalled();
  await pressOut();
  expect(openVoice).not.toHaveBeenCalled();
});
