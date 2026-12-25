/**
 * The opening scene without its cards, kept alive behind the home screen.
 */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Picture, createPicture } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import { drawScene } from '../boot/drawScene';
import { sceneFonts } from '../boot/fonts';
import useSceneClock from '../boot/useSceneClock';

export default function AuraScene({ layout }) {
  const time = useSceneClock();
  const fonts = useMemo(sceneFonts, []);
  const picture = useDerivedValue(() =>
    createPicture(canvas => {
      'worklet';
      // The status line is real text on the home screen, so none is drawn here.
      drawScene(canvas, time.value, { layout, label: '', fonts, cards: false });
    }),
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      accessible
      accessibilityRole="header"
      accessibilityLabel="AURA"
    >
      <Canvas style={styles.fill}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
