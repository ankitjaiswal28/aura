/**
 * A line of text with three pulsing dots, shown until AURA's first words arrive.
 * The dots stay still with reduce motion on.
 */
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/tokens';

const DOTS = [0, 1, 2];
const BEAT_MS = 300;

export default function TypingDots({ label }) {
  const [dots] = useState(() => DOTS.map(() => new Animated.Value(0.35)));

  useEffect(() => {
    let loop = null;
    let gone = false;
    Promise.resolve(AccessibilityInfo.isReduceMotionEnabled()).then(reduce => {
      if (gone || reduce) return;
      const fade = (dot, toValue) =>
        Animated.timing(dot, { toValue, duration: BEAT_MS, useNativeDriver: true });
      loop = Animated.loop(
        Animated.stagger(
          BEAT_MS / 2,
          dots.map(dot => Animated.sequence([fade(dot, 1), fade(dot, 0.35)])),
        ),
      );
      loop.start();
    });
    return () => {
      gone = true;
      loop?.stop();
    };
  }, [dots]);

  return (
    <View testID="typing-dots" style={styles.bubble} accessibilityLiveRegion="polite">
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row} importantForAccessibility="no-hide-descendants">
        {dots.map((opacity, index) => (
          <Animated.View key={index} style={[styles.dot, { opacity }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.edge,
    backgroundColor: colors.panel,
  },
  label: { color: colors.sky, fontSize: 15, marginRight: 10 },
  row: { flexDirection: 'row' },
  dot: { width: 7, height: 7, borderRadius: 4, marginHorizontal: 2, backgroundColor: colors.sky },
});
