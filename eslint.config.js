import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  { ignores: ['**/dist/', '**/coverage/', 'docs/prototype/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
];
