import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: [
      '**/dist/',
      'templates/**/build/',
      'tooling/simulation/recette-experience-01/build/',
      'experiences/',
      '**/coverage/',
      'docs/prototype/',
      'playwright-report/',
      'test-results/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
];
