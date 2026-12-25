/**
 * How loud the microphone is hearing, newest on the right.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/tokens';

const COUNT = 12;

export default function LevelBars({ levels }) {
  const bars = [...Array(Math.max(0, COUNT - levels.length)).fill(0), ...levels];
  return (
    <View style={styles.box} accessibilityLiveRegion="polite">
      <Text style={styles.text}>Listening…</Text>
      <View style={styles.row} importantForAccessibility="no-hide-descendants">
        {bars.map((level, index) => (
          // Speech is quiet on the linear scale, so the square root shows it better.
          <View key={index} style={[styles.bar, { height: 6 + Math.sqrt(level) * 64 }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', paddingBottom: 32 },
  text: { color: colors.sky, fontSize: 20, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', height: 72 },
  bar: { width: 6, borderRadius: 3, marginHorizontal: 3, backgroundColor: colors.yellow },
});
