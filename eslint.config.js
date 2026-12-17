const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');
const { defineConfig } = require('eslint/config');

/** Dependencies point inward: shared knows no feature, and domain code knows no screen. */
const layer = (files, group, message) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] },
});

module.exports = defineConfig([
  { ignores: ['dist/*', '.expo/*', 'expo-env.d.ts'] },
  expoConfig,
  prettierConfig,
  layer(['src/shared/**'], ['@/features/*', '@/app/*'], 'shared must not depend on features.'),
  layer(
    ['src/features/*/domain/**', 'src/features/voice/parser/**'],
    ['react', 'react-native', 'expo-router', '**/screens/*', '**/components/*', '**/*Store'],
    'Domain code must stay free of UI and storage.',
  ),
]);
