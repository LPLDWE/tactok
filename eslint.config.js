const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores(['dist/*']),
  expoConfig,
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // Expo only warns about unused code. We want it to fail the lint check.
      '@typescript-eslint/no-unused-vars': 'error',
    },
  },
]);
