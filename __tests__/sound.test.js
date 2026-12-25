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
