import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { globalIgnores } from 'eslint/config'

const tsConfigs = tseslint.configs.recommended.map(c => ({
  ...c,
  rules: {
    ...c.rules,
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'warn',
  },
}))

export default [
  globalIgnores(['dist', 'node_modules', '.wrangler']),
  {
    files: ['**/*.{js,mjs,jsx}'],
    ...js.configs.recommended,
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  ...tsConfigs,
  {
    files: ['**/*.{tsx,jsx}'],
    ...reactHooks.configs.flat.recommended,
    ...reactRefresh.configs.vite,
  },
]
