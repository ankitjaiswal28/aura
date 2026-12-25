module.exports = {
  root: true,
  extends: '@react-native',
  // The codegen spec needs its Flow tag (Babel strips the types only with it),
  // and ESLint's Flow parser crashes on the file.
  ignorePatterns: ['src/native/NativeAuraAudio.js'],
};
