import { matchFont } from '@shopify/react-native-skia';

// The three text sizes the scene is drawn with.
export function sceneFonts() {
  const font = fontSize => matchFont({ fontFamily: 'monospace', fontSize });
  return { small: font(11), medium: font(17), large: font(40) };
}
