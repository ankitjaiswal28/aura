/**
 * The AURA opening: the animated splash, played once with sound.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Pressable,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Canvas, Picture, createPicture, matchFont } from '@shopify/react-native-skia';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';

import { drawScene } from '../boot/drawScene';
import { getLayout } from '../boot/layout';
import { playBootSound } from '../boot/sound';
import { BUILD_SECONDS, statusLabel } from '../boot/timeline';
import { colors } from '../theme/tokens';

export default function AuraBoot({ status, topInset = 0, onFinished }) {
  const window = useWindowDimensions();
  const [size, setSize] = useState({ width: window.width, height: window.height });
  const [finished, setFinished] = useState(false);
  const time = useSharedValue(0);
  const still = useSharedValue(false);
  const stopSound = useRef(() => {});
  const done = useRef(false);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  const layout = useMemo(() => getLayout(size.width, size.height, topInset), [size, topInset]);
  const fonts = useMemo(() => {
    const font = fontSize => matchFont({ fontFamily: 'monospace', fontSize });
    return { small: font(11), medium: font(17), large: font(40) };
  }, []);
  const label = statusLabel(status);

  const pending = useSharedValue(0);
  const clock = useFrameCallback(frame => {
    if (still.value) return;
    pending.value += (frame.timeSincePreviousFrame ?? 0) / 1000;
    // Redraw at most about 30 times a second.
    if (pending.value < 0.03) return;
    time.value += pending.value;
    pending.value = 0;
  });

  const picture = useDerivedValue(() =>
    createPicture(canvas => {
      'worklet';
      drawScene(canvas, time.value, { layout, label, fonts });
    }),
  );

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    setFinished(true);
    onFinishedRef.current?.();
  }, []);

  const skip = useCallback(() => {
    stopSound.current();
    time.value = Math.max(time.value, BUILD_SECONDS);
    finish();
  }, [finish, time]);

  useEffect(() => {
    stopSound.current = playBootSound();
    const timer = setTimeout(finish, BUILD_SECONDS * 1000);
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (!reduce) return;
      still.value = true;
      time.value = BUILD_SECONDS;
    });
    const appState = AppState.addEventListener('change', state => {
      const active = state === 'active';
      if (!active) skip();
      clock.setActive(active);
    });
    if (AppState.currentState === 'background') skip();
    return () => {
      clearTimeout(timer);
      appState.remove();
      // After a full play the last of the sound carries into the next screen.
      if (!done.current) stopSound.current();
    };
    // Runs once per app launch.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Pressable
      style={styles.fill}
      onPress={skip}
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
      accessibilityRole="image"
      accessibilityLabel={`AURA opening, ${label}`}
    >
      <StatusBar hidden={!finished} translucent backgroundColor="transparent" barStyle="light-content" />
      <Canvas style={styles.fill}>
        <Picture picture={picture} />
      </Canvas>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
});
