/**
 * Hold to talk. With a screen reader on, one tap starts and the next one sends.
 */
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../theme/tokens';

export default function TalkButton({ recording, waiting, onPressIn, onPressOut }) {
  const [screenReader, setScreenReader] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled()?.then(setScreenReader);
  }, []);

  let label = 'Hold to talk';
  if (recording) label = screenReader ? 'Tap to send' : 'Release to send';
  else if (waiting) label = 'Waiting for reply…';
  else if (screenReader) label = 'Tap to talk';

  return (
    <Pressable
      testID="talk"
      style={[styles.button, recording && styles.live, waiting && styles.off]}
      disabled={waiting}
      onPress={screenReader ? (recording ? onPressOut : onPressIn) : undefined}
      onPressIn={screenReader ? undefined : onPressIn}
      onPressOut={screenReader ? undefined : onPressOut}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: waiting }}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'stretch',
    minHeight: 60,
    marginHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 30,
    borderWidth: 2,
    borderColor: colors.blue,
  },
  live: { backgroundColor: colors.blue },
  off: { borderColor: colors.edge },
  text: { color: colors.ink, fontSize: 18 },
});
