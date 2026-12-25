import Sound from 'react-native-sound';

// Plays the start-up sound (android res/raw). Returns a function that stops it.
// A missing or broken file leaves the opening silent.
export function playBootSound() {
  let done = false;
  let sound;
  const finish = () => {
    if (done) return;
    done = true;
    try {
      sound?.stop();
      sound?.release();
    } catch {
      // Nothing to clean up.
    }
  };
  try {
    Sound.setCategory('Playback');
    sound = new Sound('aura_boot.wav', Sound.MAIN_BUNDLE, error => {
      if (!error && !done) sound.play(finish);
    });
  } catch {
    done = true;
  }
  return finish;
}
