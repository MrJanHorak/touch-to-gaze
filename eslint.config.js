import js from '@eslint/js';
import ts from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';

/** Lower layers must never depend on the screens; screens reach storage through src/state (docs/ARCHITECTURE.md). */
const noComponents = { group: ['**/components/**'], message: 'Only App.tsx and other components may import components.' };
const noState = { group: ['**/state/**'], message: 'Pure modules stay free of app state: pass values in.' };
const noStorage = { group: ['**/storage/**'], message: 'Screens go through src/state, not straight to storage.', allowTypeImports: true };
const limit = (...patterns) => ({ '@typescript-eslint/no-restricted-imports': ['error', { patterns }] });

export default ts.config(
  { ignores: ['dist', 'dev-dist', 'coverage', 'public', 'node_modules'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...ts.configs.recommended],
    plugins: { 'react-hooks': hooks },
    languageOptions: { parserOptions: { project: './tsconfig.app.json', tsconfigRootDir: import.meta.dirname } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      // A forgotten promise is a silently lost save: say `void` or handle it.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-undef': 'off', // TypeScript checks this
    },
  },
  { files: ['src/components/**'], ignores: ['**/*.test.tsx'], rules: limit(noStorage) },
  { files: ['src/{input,vision,voice,state,storage}/**'], rules: limit(noComponents) },
  { files: ['src/{prediction,obf,messageBank,types,storage,backup,util,media,send,i18n}/**'], rules: limit(noComponents, noState) },
);
