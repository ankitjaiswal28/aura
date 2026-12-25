import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';

import { BUILD_SECONDS } from './timeline';

// Seconds on the opening's timeline, for scenes shown after it: everything is
// already built, and it holds still with reduce motion.
export default function useSceneClock() {
  const time = useSharedValue(BUILD_SECONDS);
  const still = useSharedValue(false);
  const pending = useSharedValue(0);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      still.value = reduce;
    });
  }, [still]);

  useFrameCallback(frame => {
    if (still.value) return;
    pending.value += (frame.timeSincePreviousFrame ?? 0) / 1000;
    // Redraw at most about 30 times a second.
    if (pending.value < 0.03) return;
    time.value += pending.value;
    pending.value = 0;
  });

  return time;
}
