import js from '@eslint/js';
import ts from 'typescript-eslint';
import globals from 'globals';

export default ts.config(
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // Money is satang integers only. Catch float math on money at review time.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Identifier[name=/^(price|amount|total|subtotal|fee)$/]',
          message: 'Money identifiers must be suffixed _satang (see CLAUDE.md > Money).'
        }
      ]
    }
  },
  {
    // money.ts is the one file allowed to name a bare money local: it *is* the
    // satang<->baht conversion boundary.
    files: ['packages/shared/src/money.ts'],
    rules: { 'no-restricted-syntax': 'off' }
  },
  {
    // Ambient declaration files exist to merge empty interfaces into upstream types.
    files: ['**/*.d.ts'],
    rules: { '@typescript-eslint/no-empty-object-type': 'off' }
  },
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.svelte-kit/**',
      '**/.wrangler/**',
      '**/.turbo/**'
    ]
  }
);
