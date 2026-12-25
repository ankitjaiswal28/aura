/**
 * The small living AURA mark: the turning sphere and rings of the opening.
 */
import React from 'react';
import { View } from 'react-native';
import { Canvas, Picture, createPicture } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import { drawCore } from '../boot/drawScene';
import useSceneClock from '../boot/useSceneClock';

export default function AuraCore({ size }) {
  const time = useSceneClock();
  const picture = useDerivedValue(() =>
    createPicture(canvas => {
      'worklet';
      drawCore(canvas, time.value, size);
    }),
  );

  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Canvas style={{ width: size, height: size }}>
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
}
