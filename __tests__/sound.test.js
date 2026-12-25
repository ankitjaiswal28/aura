import { playBootSound } from '../src/boot/sound';

jest.mock('react-native-sound', () => {
  const Sound = jest.fn().mockImplementation((file, base, onLoad) => {
    setTimeout(() => onLoad(new Error('no file')), 0);
    return { play: jest.fn(), stop: jest.fn(), release: jest.fn() };
  });
  Sound.setCategory = jest.fn();
  Sound.MAIN_BUNDLE = '';
  return Sound;
});

test('a sound that fails to load stays silent and never throws', async () => {
  const stop = playBootSound();
  await new Promise(done => setTimeout(done, 5));
  const Sound = require('react-native-sound');
  expect(Sound.mock.results[0].value.play).not.toHaveBeenCalled();
  expect(() => {
    stop();
    stop();
  }).not.toThrow();
});

test('does not take audio focus from other apps', () => {
  playBootSound()();
  expect(require('react-native-sound').setCategory).toHaveBeenCalledWith('Playback', true);
});

test('a sound stopped before it loads is released once it has', () => {
  const Sound = require('react-native-sound');
  const player = { play: jest.fn(), stop: jest.fn(), release: jest.fn() };
  let loaded;
  Sound.mockImplementationOnce((file, base, onLoad) => {
    loaded = onLoad;
    return player;
  });
  playBootSound()();
  player.release.mockClear();
  loaded(null);
  expect(player.release).toHaveBeenCalled();
  expect(player.play).not.toHaveBeenCalled();
});
