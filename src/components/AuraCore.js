/**
 * The living AURA mark on the home screen: turning arcs round a breathing centre.
 */
import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { colors } from '../theme/tokens';

const SIZE = 220;

export default function AuraCore() {
  const turn = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let loops = [];
    let gone = false;
    const run = (value, toValue, duration, easing) =>
      Animated.timing(value, { toValue, duration, easing, useNativeDriver: true });
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (reduce || gone) return;
      loops = [
        Animated.loop(run(turn, 1, 9000, Easing.linear)),
        Animated.loop(
          Animated.sequence([
            run(breath, 1, 1600, Easing.inOut(Easing.sin)),
            run(breath, 0, 1600, Easing.inOut(Easing.sin)),
          ]),
        ),
      ];
      loops.forEach(loop => loop.start());
    });
    return () => {
      gone = true;
      loops.forEach(loop => loop.stop());
    };
  }, [turn, breath]);

  const spin = (from, to) => ({
    transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) }],
  });
  const swell = to => ({
    transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, to] }) }],
  });

  return (
    <View style={styles.box} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[styles.ring, styles.halo, swell(1.08)]} />
      <Animated.View style={[styles.ring, styles.outer, spin('0deg', '360deg')]} />
      <Animated.View style={[styles.ring, styles.middle, spin('360deg', '-360deg')]} />
      <Animated.View style={[styles.ring, styles.inner, spin('0deg', '720deg')]} />
      <Animated.View style={[styles.ring, styles.glow, swell(1.35)]} />
      <Animated.View style={[styles.ring, styles.centre, swell(1.18)]} />
    </View>
  );
}

const round = size => ({ width: size, height: size, borderRadius: size / 2 });

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
  halo: { ...round(SIZE - 8), borderWidth: 1, borderColor: colors.edge },
  outer: {
    ...round(SIZE - 36),
    borderWidth: 3,
    borderColor: 'transparent',
    borderTopColor: colors.blue,
    borderBottomColor: colors.blue,
  },
  middle: {
    ...round(SIZE - 72),
    borderWidth: 2,
    borderColor: 'transparent',
    borderLeftColor: colors.yellow,
  },
  inner: {
    ...round(SIZE - 108),
    borderWidth: 5,
    borderColor: 'transparent',
    borderTopColor: colors.sky,
    borderRightColor: colors.sky,
  },
  glow: { ...round(56), backgroundColor: colors.yellow, opacity: 0.18 },
  centre: { ...round(36), backgroundColor: colors.yellow },
});
