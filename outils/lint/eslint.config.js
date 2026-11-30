// ESLint de Travaux : npm run lint (depuis la racine). Motifs relatifs à la racine (option --config).
// shortcut: ESLint vit ici avec son propre TypeScript 6 car typescript-eslint refuse TypeScript 7 ;
// à remettre à la racine quand typescript-eslint acceptera TypeScript 7 (voir docs/outillage-developpement.md).
import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import { defineConfig } from 'eslint/config'

export default defineConfig([
  { ignores: ['dist/', 'dev-dist/', 'node_modules/', 'outils/', 'test-results/', 'playwright-report/', 'export-analyse/', '.playwright-mcp/'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
    rules: {
      // `_pertes` : paramètre volontairement ignoré par certaines fiches ; `{ date, ...reste }` : on retire des champs
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }],
      // `any` sert à lire des sauvegardes et prix venus de l'extérieur, ensuite vérifiés champ par champ
      '@typescript-eslint/no-explicit-any': 'off',
      // 2 usages existants qui fonctionnent (store.tsx, Champs.tsx) : signalés sans bloquer
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  {
    files: ['scripts/**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
    rules: { 'no-unused-vars': ['error', { ignoreRestSiblings: true }] },
  },
])
